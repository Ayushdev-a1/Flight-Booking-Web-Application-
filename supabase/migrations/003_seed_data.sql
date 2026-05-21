-- Seed data for Flight Management App

-- Disable RLS temporarily for seeding
ALTER TABLE flights DISABLE ROW LEVEL SECURITY;
ALTER TABLE seats DISABLE ROW LEVEL SECURITY;

-- Insert flights (8 flights across 4 routes)
-- Route 1: NYC to LAX
INSERT INTO flights (flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('AA101', 'NYC', 'LAX', CURRENT_TIMESTAMP + INTERVAL '2 days', CURRENT_TIMESTAMP + INTERVAL '2 days 5 hours', 'Boeing 777', 'scheduled', 299.99),
  ('AA102', 'NYC', 'LAX', CURRENT_TIMESTAMP + INTERVAL '3 days', CURRENT_TIMESTAMP + INTERVAL '3 days 5 hours', 'Airbus A380', 'scheduled', 249.99)
ON CONFLICT (flight_no) DO NOTHING;

-- Route 2: NYC to London
INSERT INTO flights (flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('BA201', 'NYC', 'LHR', CURRENT_TIMESTAMP + INTERVAL '2 days 8 hours', CURRENT_TIMESTAMP + INTERVAL '3 days', 'Boeing 747', 'scheduled', 499.99),
  ('BA202', 'NYC', 'LHR', CURRENT_TIMESTAMP + INTERVAL '4 days', CURRENT_TIMESTAMP + INTERVAL '4 days 8 hours', 'Airbus A350', 'scheduled', 449.99)
ON CONFLICT (flight_no) DO NOTHING;

-- Route 3: LAX to Tokyo
INSERT INTO flights (flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('JAL301', 'LAX', 'NRT', CURRENT_TIMESTAMP + INTERVAL '1 day', CURRENT_TIMESTAMP + INTERVAL '1 day 11 hours', 'Boeing 787', 'scheduled', 599.99),
  ('JAL302', 'LAX', 'NRT', CURRENT_TIMESTAMP + INTERVAL '3 days 6 hours', CURRENT_TIMESTAMP + INTERVAL '4 days 5 hours', 'Boeing 777', 'scheduled', 549.99)
ON CONFLICT (flight_no) DO NOTHING;

-- Route 4: London to Paris
INSERT INTO flights (flight_no, origin, destination, departs_at, arrives_at, aircraft_type, status, base_price)
VALUES
  ('BA401', 'LHR', 'CDG', CURRENT_TIMESTAMP + INTERVAL '2 days 10 hours', CURRENT_TIMESTAMP + INTERVAL '2 days 12 hours', 'Airbus A320', 'scheduled', 149.99),
  ('AF402', 'LHR', 'CDG', CURRENT_TIMESTAMP + INTERVAL '4 days 14 hours', CURRENT_TIMESTAMP + INTERVAL '4 days 16 hours', 'Boeing 737', 'scheduled', 129.99)
ON CONFLICT (flight_no) DO NOTHING;

-- Function to create seats for a flight
CREATE OR REPLACE FUNCTION create_seats_for_flight(flight_uuid UUID)
RETURNS void AS $$
DECLARE
  row INT;
  seat_letter CHAR;
  seat_num VARCHAR;
BEGIN
  -- Create seat map: 6 rows economy (A-F columns), 4 rows business (A-D columns), 2 rows first (A-B columns)
  
  -- Economy: rows 1-6, columns A-F
  FOR row IN 1..6 LOOP
    FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D', 'E', 'F'] LOOP
      seat_num := row::VARCHAR || seat_letter;
      INSERT INTO seats (flight_id, seat_number, class, is_available, extra_fee)
      VALUES (flight_uuid, seat_num, 'economy'::seat_class, TRUE, 0)
      ON CONFLICT (flight_id, seat_number) DO NOTHING;
    END LOOP;
  END LOOP;

  -- Business: rows 7-10, columns A-D
  FOR row IN 7..10 LOOP
    FOREACH seat_letter IN ARRAY ARRAY['A', 'B', 'C', 'D'] LOOP
      seat_num := row::VARCHAR || seat_letter;
      INSERT INTO seats (flight_id, seat_number, class, is_available, extra_fee)
      VALUES (flight_uuid, seat_num, 'business'::seat_class, TRUE, 150)
      ON CONFLICT (flight_id, seat_number) DO NOTHING;
    END LOOP;
  END LOOP;

  -- First: rows 11-12, columns A-B
  FOR row IN 11..12 LOOP
    FOREACH seat_letter IN ARRAY ARRAY['A', 'B'] LOOP
      seat_num := row::VARCHAR || seat_letter;
      INSERT INTO seats (flight_id, seat_number, class, is_available, extra_fee)
      VALUES (flight_uuid, seat_num, 'first'::seat_class, TRUE, 300)
      ON CONFLICT (flight_id, seat_number) DO NOTHING;
    END LOOP;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Create seats for all flights
DO $$
DECLARE
  flight_record RECORD;
BEGIN
  FOR flight_record IN SELECT id FROM flights LOOP
    PERFORM create_seats_for_flight(flight_record.id);
  END LOOP;
END $$;

-- Re-enable RLS
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE seats ENABLE ROW LEVEL SECURITY;

-- Create test user account (credentials will be shared in README)
-- Note: In production, use Supabase Auth UI to create users
-- These are placeholder emails - actual testing will be done with real auth
INSERT INTO auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, invited_at, confirmation_token, confirmation_sent_at, recovery_token, recovery_sent_at, email_change_token_new, email_change, email_change_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, created_at, updated_at, phone, phone_confirmed_at, phone_change_token, phone_change_sent_at)
VALUES
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'test@example.com', crypt('Test@123456', gen_salt('bf')), CURRENT_TIMESTAMP, NULL, '', NULL, '', NULL, '', '', NULL, NULL, '{"provider":"email","providers":["email"]}'::jsonb, '{"name":"Test User"}'::jsonb, FALSE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL, NULL, '', NULL)
ON CONFLICT DO NOTHING;

DROP FUNCTION create_seats_for_flight(UUID);
