// Flight Types
export interface Flight {
  id: string;
  flight_no: string;
  origin: string;
  destination: string;
  departs_at: string;
  arrives_at: string;
  aircraft_type: string;
  status: "scheduled" | "boarding" | "departed" | "landed" | "cancelled";
  base_price: number;
  created_at?: string;
  updated_at?: string;
}

// Seat Types
export interface Seat {
  id: string;
  flight_id: string;
  seat_number: string;
  class: "economy" | "business" | "first";
  is_available: boolean;
  extra_fee: number;
  created_at?: string;
  updated_at?: string;
}

// Booking Types
export interface Booking {
  id: string;
  user_id: string;
  flight_id: string;
  seat_id: string;
  status: "confirmed" | "rescheduled" | "cancelled";
  booked_at: string;
  total_price: number;
  pnr_code: string;
  created_at?: string;
  updated_at?: string;
}

// Passenger Types
export interface Passenger {
  id: string;
  booking_id: string;
  full_name: string;
  passport_no: string;
  nationality: string;
  dob: string;
  created_at?: string;
  updated_at?: string;
}

// Reschedule Types
export interface Reschedule {
  id: string;
  booking_id: string;
  old_flight_id: string;
  new_flight_id: string;
  requested_at: string;
  fee_charged: number;
  created_at?: string;
  updated_at?: string;
}

// Booking Details (combined view)
export interface BookingDetails extends Booking {
  flight?: Flight;
  seat?: Seat;
  passengers?: Passenger[];
}

// Search Query Type
export interface SearchQuery {
  origin: string;
  destination: string;
  departureDate: string;
  passengerCount: number;
  class?: "economy" | "business" | "first";
}

// Auth User Type
export interface AuthUser {
  id: string;
  email: string;
  user_metadata?: Record<string, unknown>;
}

// API Response Type
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  success: boolean;
}
