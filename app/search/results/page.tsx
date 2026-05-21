import ResultsClient from "./ResultsClient";
import { createServerClient_ } from "@/lib/supabase/server";
import type { Flight, SearchQuery } from "@/types";

interface SearchResultsPageProps {
  searchParams: {
    origin?: string;
    destination?: string;
    departureDate?: string;
    passengerCount?: string;
    class?: string;
  };
}

const isSeatClass = (value?: string): value is SearchQuery["class"] =>
  value === "economy" || value === "business" || value === "first";

export default async function SearchResultsPage({
  searchParams,
}: SearchResultsPageProps) {
  const passengerCount = Number(searchParams.passengerCount || "1");
  const initialSearchQuery =
    searchParams.origin && searchParams.destination && searchParams.departureDate
      ? {
          origin: searchParams.origin,
          destination: searchParams.destination,
          departureDate: searchParams.departureDate,
          passengerCount: Number.isFinite(passengerCount) ? passengerCount : 1,
          class: isSeatClass(searchParams.class) ? searchParams.class : "economy",
        }
      : null;

  let initialFlights: Flight[] = [];

  if (initialSearchQuery) {
    const supabase = await createServerClient_();
    const { data } = await supabase
      .from("flights")
      .select("*")
      .eq("origin", initialSearchQuery.origin)
      .eq("destination", initialSearchQuery.destination)
      .gte("departs_at", `${initialSearchQuery.departureDate}T00:00:00`)
      .lt("departs_at", `${initialSearchQuery.departureDate}T23:59:59`)
      .order("departs_at", { ascending: true });

    initialFlights = (data || []) as Flight[];
  }

  return (
    <ResultsClient
      initialFlights={initialFlights}
      initialSearchQuery={initialSearchQuery}
    />
  );
}
