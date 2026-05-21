-- Create ENUM types
CREATE TYPE flight_status AS ENUM ('scheduled', 'boarding', 'departed', 'landed', 'cancelled');
CREATE TYPE seat_class AS ENUM ('economy', 'business', 'first');
CREATE TYPE booking_status AS ENUM ('confirmed', 'rescheduled', 'cancelled');

-- Create flights table
CREATE TABLE flights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_no VARCHAR(10) NOT NULL UNIQUE,
  origin VARCHAR(3) NOT NULL,
  destination VARCHAR(3) NOT NULL,
  departs_at TIMESTAMP WITH TIME ZONE NOT NULL,
  arrives_at TIMESTAMP WITH TIME ZONE NOT NULL,
  aircraft_type VARCHAR(50) NOT NULL,
  status flight_status DEFAULT 'scheduled',
  base_price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT flight_price_positive CHECK (base_price > 0),
  CONSTRAINT flight_departure_before_arrival CHECK (departs_at < arrives_at)
);

CREATE INDEX flights_origin_destination_idx ON flights(origin, destination, departs_at);
CREATE INDEX flights_status_idx ON flights(status);

-- Create seats table
CREATE TABLE seats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_id UUID NOT NULL REFERENCES flights(id) ON DELETE CASCADE,
  seat_number VARCHAR(5) NOT NULL,
  class seat_class NOT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  extra_fee DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT seat_extra_fee_non_negative CHECK (extra_fee >= 0),
  UNIQUE(flight_id, seat_number)
);

CREATE INDEX seats_flight_id_idx ON seats(flight_id);
CREATE INDEX seats_available_idx ON seats(flight_id, is_available);

-- Create bookings table
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  flight_id UUID NOT NULL REFERENCES flights(id) ON DELETE RESTRICT,
  seat_id UUID NOT NULL REFERENCES seats(id) ON DELETE RESTRICT,
  status booking_status DEFAULT 'confirmed',
  booked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  total_price DECIMAL(10, 2) NOT NULL,
  pnr_code VARCHAR(6) NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT booking_price_positive CHECK (total_price > 0)
);

CREATE INDEX bookings_user_id_idx ON bookings(user_id);
CREATE INDEX bookings_flight_id_idx ON bookings(flight_id);
CREATE INDEX bookings_pnr_code_idx ON bookings(pnr_code);
CREATE INDEX bookings_status_idx ON bookings(status);

-- Create passengers table
CREATE TABLE passengers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  passport_no VARCHAR(20) NOT NULL,
  nationality VARCHAR(3) NOT NULL,
  dob DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX passengers_booking_id_idx ON passengers(booking_id);

-- Create reschedules table
CREATE TABLE reschedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  old_flight_id UUID NOT NULL REFERENCES flights(id) ON DELETE RESTRICT,
  new_flight_id UUID NOT NULL REFERENCES flights(id) ON DELETE RESTRICT,
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  fee_charged DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT reschedule_fee_non_negative CHECK (fee_charged >= 0)
);

CREATE INDEX reschedules_booking_id_idx ON reschedules(booking_id);

-- Enable RLS on all tables
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE passengers ENABLE ROW LEVEL SECURITY;
ALTER TABLE reschedules ENABLE ROW LEVEL SECURITY;

-- RLS Policies for flights (public read)
CREATE POLICY "Flights are viewable by everyone" ON flights
  FOR SELECT USING (true);

-- RLS Policies for seats (public read)
CREATE POLICY "Seats are viewable by everyone" ON seats
  FOR SELECT USING (true);

-- RLS Policies for bookings (users can only see their own)
CREATE POLICY "Users can view their own bookings" ON bookings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bookings" ON bookings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookings" ON bookings
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bookings" ON bookings
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for passengers (accessible through booking)
CREATE POLICY "Users can view passengers of their bookings" ON passengers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = passengers.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert passengers for their bookings" ON passengers
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = passengers.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update passengers of their bookings" ON passengers
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = passengers.booking_id
      AND bookings.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = passengers.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

-- RLS Policies for reschedules (accessible through booking)
CREATE POLICY "Users can view reschedules of their bookings" ON reschedules
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = reschedules.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert reschedules for their bookings" ON reschedules
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = reschedules.booking_id
      AND bookings.user_id = auth.uid()
    )
  );

-- Create function to generate PNR code
CREATE OR REPLACE FUNCTION generate_pnr_code()
RETURNS VARCHAR AS $$
DECLARE
  chars VARCHAR := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result VARCHAR := '';
  i INT;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, (floor(random() * length(chars)) + 1)::INT, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate PNR code
CREATE OR REPLACE FUNCTION set_pnr_code()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.pnr_code IS NULL THEN
    NEW.pnr_code := generate_pnr_code();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bookings_set_pnr_before_insert
BEFORE INSERT ON bookings
FOR EACH ROW
EXECUTE FUNCTION set_pnr_code();

-- Enforce cancellation policy at the database level.
CREATE OR REPLACE FUNCTION reject_late_booking_cancellation()
RETURNS TRIGGER AS $$
DECLARE
  v_departs_at TIMESTAMP WITH TIME ZONE;
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status <> 'cancelled' THEN
    SELECT departs_at INTO v_departs_at FROM flights WHERE id = NEW.flight_id;

    IF v_departs_at < CURRENT_TIMESTAMP + INTERVAL '2 hours' THEN
      RAISE EXCEPTION 'Cannot cancel booking within 2 hours of departure';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bookings_reject_late_cancellation
BEFORE UPDATE OF status ON bookings
FOR EACH ROW
EXECUTE FUNCTION reject_late_booking_cancellation();

-- Publish seat changes for Supabase Realtime subscriptions.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
    AND NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'seats'
    ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE seats;
  END IF;
END $$;

-- Create trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER flights_update_timestamp BEFORE UPDATE ON flights
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER seats_update_timestamp BEFORE UPDATE ON seats
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER bookings_update_timestamp BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER passengers_update_timestamp BEFORE UPDATE ON passengers
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();
CREATE TRIGGER reschedules_update_timestamp BEFORE UPDATE ON reschedules
  FOR EACH ROW EXECUTE FUNCTION update_timestamp();
