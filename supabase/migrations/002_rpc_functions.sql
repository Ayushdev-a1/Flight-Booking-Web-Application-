-- RPC function for atomic seat locking and booking creation
CREATE OR REPLACE FUNCTION lock_seat_and_create_booking(
  p_user_id UUID,
  p_flight_id UUID,
  p_seat_id UUID,
  p_total_price DECIMAL,
  p_passenger_name VARCHAR,
  p_passport_no VARCHAR,
  p_nationality VARCHAR,
  p_dob DATE
)
RETURNS JSON AS $$
DECLARE
  v_booking_id UUID;
  v_pnr_code VARCHAR;
  v_seat_available BOOLEAN;
  v_flight_departs_at TIMESTAMP;
BEGIN
  -- Check if seat is available
  SELECT is_available INTO v_seat_available FROM seats WHERE id = p_seat_id FOR UPDATE;
  
  IF NOT v_seat_available THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Seat is no longer available'
    );
  END IF;

  -- Check flight departure time (for validation)
  SELECT departs_at INTO v_flight_departs_at FROM flights WHERE id = p_flight_id;

  -- Create booking
  INSERT INTO bookings (user_id, flight_id, seat_id, total_price, status)
  VALUES (p_user_id, p_flight_id, p_seat_id, p_total_price, 'confirmed')
  RETURNING id, pnr_code INTO v_booking_id, v_pnr_code;

  -- Mark seat as unavailable
  UPDATE seats SET is_available = FALSE WHERE id = p_seat_id;

  -- Create passenger record
  INSERT INTO passengers (booking_id, full_name, passport_no, nationality, dob)
  VALUES (v_booking_id, p_passenger_name, p_passport_no, p_nationality, p_dob);

  RETURN json_build_object(
    'success', true,
    'booking_id', v_booking_id,
    'pnr_code', v_pnr_code,
    'error', NULL
  ); 
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC function for cancelling booking with time check
CREATE OR REPLACE FUNCTION cancel_booking_with_check(
  p_booking_id UUID,
  p_user_id UUID
)
RETURNS JSON AS $$
DECLARE
  v_flight_id UUID;
  v_seat_id UUID;
  v_departs_at TIMESTAMP;
  v_hours_until_departure DECIMAL;
BEGIN
  -- Get booking details
  SELECT flight_id, seat_id INTO v_flight_id, v_seat_id
  FROM bookings
  WHERE id = p_booking_id AND user_id = p_user_id;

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

  -- Check if within 2 hours of departure
  IF v_hours_until_departure < 2 THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Cannot cancel booking within 2 hours of departure'
    );
  END IF;

  -- Update booking status
  UPDATE bookings SET status = 'cancelled' WHERE id = p_booking_id;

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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RPC function for rescheduling booking
CREATE OR REPLACE FUNCTION reschedule_booking(
  p_booking_id UUID,
  p_user_id UUID,
  p_new_flight_id UUID,
  p_new_seat_id UUID
)
RETURNS JSON AS $$
DECLARE
  v_old_flight_id UUID;
  v_old_seat_id UUID;
  v_new_seat_available BOOLEAN;
  v_new_flight_price DECIMAL;
  v_old_flight_price DECIMAL;
  v_current_total_price DECIMAL;
  v_fee_charged DECIMAL;
  v_new_total_price DECIMAL;
BEGIN
  -- Get current booking details
  SELECT flight_id, seat_id, total_price
  INTO v_old_flight_id, v_old_seat_id, v_current_total_price
  FROM bookings
  WHERE id = p_booking_id AND user_id = p_user_id;

  IF v_old_flight_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Booking not found'
    );
  END IF;

  -- Check if new seat is available
  SELECT is_available INTO v_new_seat_available FROM seats WHERE id = p_new_seat_id FOR UPDATE;

  IF NOT v_new_seat_available THEN
    RETURN json_build_object(
      'success', false,
      'error', 'New seat is not available'
    );
  END IF;

  -- Get prices
  SELECT base_price INTO v_old_flight_price FROM flights WHERE id = v_old_flight_id;
  SELECT base_price INTO v_new_flight_price FROM flights WHERE id = p_new_flight_id;

  -- Calculate fee (difference in base price)
  v_fee_charged := GREATEST(v_new_flight_price - v_old_flight_price, 0);
  v_new_total_price := v_current_total_price + v_fee_charged;

  -- Update booking
  UPDATE bookings
  SET flight_id = p_new_flight_id, seat_id = p_new_seat_id, total_price = v_new_total_price, status = 'rescheduled'
  WHERE id = p_booking_id;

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
$$ LANGUAGE plpgsql SECURITY DEFINER;
