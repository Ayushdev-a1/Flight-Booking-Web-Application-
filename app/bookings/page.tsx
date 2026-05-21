import BookingsClient from "./BookingsClient";
import { createServerClient_ } from "@/lib/supabase/server";
import type { BookingDetails } from "@/types";

export default async function MyBookingsPage() {
  const supabase = await createServerClient_();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let initialBookings: BookingDetails[] = [];

  if (user) {
    const { data } = await supabase
      .from("bookings")
      .select(
        `
        *,
        flight:flights(*),
        seat:seats(*),
        passengers(*)
      `
      )
      .eq("user_id", user.id)
      .order("booked_at", { ascending: false });

    initialBookings = (data || []) as BookingDetails[];
  }

  return (
    <BookingsClient
      initialBookings={initialBookings}
      hasServerSession={Boolean(user)}
    />
  );
}
