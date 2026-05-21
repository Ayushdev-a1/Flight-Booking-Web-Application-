import SeatSelectionClient from "./SeatSelectionClient";
import { createServerClient_ } from "@/lib/supabase/server";
import type { Flight, Seat } from "@/types";

interface SeatSelectionPageProps {
  params: {
    id: string;
  };
}

export default async function SeatSelectionPage({ params }: SeatSelectionPageProps) {
  const supabase = await createServerClient_();

  const [{ data: flight }, { data: seats }] = await Promise.all([
    supabase.from("flights").select("*").eq("id", params.id).single(),
    supabase
      .from("seats")
      .select("*")
      .eq("flight_id", params.id)
      .order("seat_number", { ascending: true }),
  ]);

  return (
    <SeatSelectionClient
      flightId={params.id}
      initialFlight={(flight || null) as Flight | null}
      initialSeats={(seats || []) as Seat[]}
    />
  );
}
