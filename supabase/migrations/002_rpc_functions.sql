-- RPC function for atomic seat locking and booking creation.
-- User identity and pricing are derived inside Postgres so the browser cannot spoof them.
CREATE OR REPLACE FUNCTION lock_seat_and_create_booking(
  p_flight_id UUID,
  p_seat_id UUID,
  p_passengers JSONB
)
RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_booking_id UUID;
  v_pnr_code VARCHAR;
  v_seat RECORD;
  v_flight RECORD;
  v_passenger_count INT;
  v_total_price DECIMAL;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Authentication required');
  END IF;

  IF p_passengers IS NULL OR jsonb_typeof(p_passengers) <> 'array' THEN
    RETURN json_build_object('success', false, 'error', 'Passenger list is required');
  END IF;

  v_passenger_count := jsonb_array_length(p_passengers);

  IF v_passenger_count < 1 OR v_passenger_count > 6 THEN
    RETURN json_build_object('success', false, 'error', 'Passenger count must be between 1 and 6');
  END IF;

  SELECT * INTO v_flight FROM flights WHERE id = p_flight_id;

  IF v_flight.id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Flight not found');
  END IF;

  IF v_flight.status <> 'scheduled' THEN
    RETURN json_build_object('success', false, 'error', 'Flight is not available for booking');
  END IF;

  IF v_flight.departs_at <= CURRENT_TIMESTAMP THEN
    RETURN json_build_object('success', false, 'error', 'Cannot book a departed flight');
  END IF;

  SELECT * INTO v_seat FROM seats WHERE id = p_seat_id FOR UPDATE;

  IF v_seat.id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Seat not found');
  END IF;

  IF v_seat.flight_id <> p_flight_id THEN
    RETURN json_build_object('success', false, 'error', 'Seat does not belong to the selected flight');
  END IF;

  IF NOT v_seat.is_available THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Seat is no longer available'
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(p_passengers) AS passenger(
      full_name TEXT,
      passport_no TEXT,
      nationality TEXT,
      dob DATE
    )
    WHERE passenger.full_name IS NULL
      OR btrim(passenger.full_name) = ''
      OR passenger.passport_no IS NULL
      OR btrim(passenger.passport_no) = ''
      OR passenger.nationality IS NULL
      OR btrim(passenger.nationality) = ''
      OR passenger.dob IS NULL
      OR passenger.dob >= CURRENT_DATE
  ) THEN
    RETURN json_build_object('success', false, 'error', 'Passenger details are incomplete or invalid');
  END IF;

  v_total_price := (v_flight.base_price + v_seat.extra_fee) * v_passenger_count;

  -- Create booking
  INSERT INTO bookings (user_id, flight_id, seat_id, total_price, status)
  VALUES (v_user_id, p_flight_id, p_seat_id, v_total_price, 'confirmed')
  RETURNING id, pnr_code INTO v_booking_id, v_pnr_code;

  -- Mark seat as unavailable
  UPDATE seats SET is_available = FALSE WHERE id = p_seat_id;

  -- Create passenger records
  INSERT INTO passengers (booking_id, full_name, passport_no, nationality, dob)
  SELECT
    v_booking_id,
    btrim(passenger.full_name),
    upper(btrim(passenger.passport_no)),
    upper(btrim(passenger.nationality)),
    passenger.dob
  FROM jsonb_to_recordset(p_passengers) AS passenger(
    full_name TEXT,
    passport_no TEXT,
    nationality TEXT,
    dob DATE
  );

  RETURN json_build_object(
    'success', true,
    'booking_id', v_booking_id,
    'pnr_code', v_pnr_code,
    'total_price', v_total_price,
    'error', NULL
  ); 
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

-- RPC function for cancelling booking with time check
CREATE OR REPLACE FUNCTION cancel_booking_with_check(
  p_booking_id UUID
)
RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_flight_id UUID;
  v_seat_id UUID;
  v_departs_at TIMESTAMP;
  v_hours_until_departure DECIMAL;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Authentication required');
  END IF;

  -- Get booking details
  SELECT flight_id, seat_id INTO v_flight_id, v_seat_id
  FROM bookings
  WHERE id = p_booking_id AND user_id = v_user_id AND status <> 'cancelled'
  FOR UPDATE;

  IF v_flight_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Booking not found'
    );
  END IF;

  -- Get flight departure time
  SELECT departs_at INTO v_departs_at FROM flights WHERE id = v_flight_id;

  -- Calculate hours until departure
  v_hours_until_departure := EXTRACT(EPOCH FROM (v_departs_at - CURRENT_TIMESTAMP)) / 3600;

  -- Check if within 2 hours of departure. The bookings trigger enforces this too.
  IF v_hours_until_departure < 2 THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Cannot cancel booking within 2 hours of departure'
    );
  END IF;

  -- Update booking status
  UPDATE bookings SET status = 'cancelled' WHERE id = p_booking_id AND user_id = v_user_id;

  -- Free the seat
  UPDATE seats SET is_available = TRUE WHERE id = v_seat_id;

  RETURN json_build_object(
    'success', true,
    'error', NULL
  );
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;

-- RPC function for rescheduling booking
CREATE OR REPLACE FUNCTION reschedule_booking(
  p_booking_id UUID,
  p_new_flight_id UUID,
  p_new_seat_id UUID
)
RETURNS JSON AS $$
DECLARE
  v_user_id UUID;
  v_old_flight_id UUID;
  v_old_seat_id UUID;
  v_old_flight RECORD;
  v_new_flight RECORD;
  v_new_seat RECORD;
  v_passenger_count INT;
  v_new_flight_price DECIMAL;
  v_old_flight_price DECIMAL;
  v_fee_charged DECIMAL;
  v_new_total_price DECIMAL;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Authentication required');
  END IF;

  -- Get current booking details
  SELECT flight_id, seat_id
  INTO v_old_flight_id, v_old_seat_id
  FROM bookings
  WHERE id = p_booking_id AND user_id = v_user_id AND status <> 'cancelled'
  FOR UPDATE;

  IF v_old_flight_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Booking not found'
    );
  END IF;

  SELECT * INTO v_old_flight FROM flights WHERE id = v_old_flight_id;
  SELECT * INTO v_new_flight FROM flights WHERE id = p_new_flight_id;

  IF v_new_flight.id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'New flight not found');
  END IF;

  IF v_old_flight.origin <> v_new_flight.origin
    OR v_old_flight.destination <> v_new_flight.destination THEN
    RETURN json_build_object('success', false, 'error', 'Reschedule flight must be on the same route');
  END IF;

  IF v_new_flight.departs_at <= CURRENT_TIMESTAMP THEN
    RETURN json_build_object('success', false, 'error', 'New flight has already departed');
  END IF;

  IF v_new_flight.status <> 'scheduled' THEN
    RETURN json_build_object('success', false, 'error', 'New flight is not available');
  END IF;

  -- Check if new seat is available
  SELECT * INTO v_new_seat FROM seats WHERE id = p_new_seat_id FOR UPDATE;

  IF v_new_seat.id IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'New seat not found');
  END IF;

  IF v_new_seat.flight_id <> p_new_flight_id THEN
    RETURN json_build_object('success', false, 'error', 'New seat does not belong to the new flight');
  END IF;

  IF NOT v_new_seat.is_available THEN
    RETURN json_build_object(
      'success', false,
      'error', 'New seat is not available'
    );
  END IF;

  -- Get prices
  v_old_flight_price := v_old_flight.base_price;
  v_new_flight_price := v_new_flight.base_price;
  SELECT count(*) INTO v_passenger_count FROM passengers WHERE booking_id = p_booking_id;

  -- Calculate fee (difference in base price)
  v_fee_charged := GREATEST(v_new_flight_price - v_old_flight_price, 0) * v_passenger_count;
  v_new_total_price := (v_new_flight.base_price + v_new_seat.extra_fee) * v_passenger_count;

  -- Update booking
  UPDATE bookings
  SET flight_id = p_new_flight_id, seat_id = p_new_seat_id, total_price = v_new_total_price, status = 'rescheduled'
  WHERE id = p_booking_id AND user_id = v_user_id;

  -- Free old seat
  UPDATE seats SET is_available = TRUE WHERE id = v_old_seat_id;

  -- Occupy new seat
  UPDATE seats SET is_available = FALSE WHERE id = p_new_seat_id;

  -- Record reschedule
  INSERT INTO reschedules (booking_id, old_flight_id, new_flight_id, fee_charged)
  VALUES (p_booking_id, v_old_flight_id, p_new_flight_id, v_fee_charged);

  RETURN json_build_object(
    'success', true,
    'fee_charged', v_fee_charged,
    'new_total_price', v_new_total_price,
    'error', NULL
  );
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth;
