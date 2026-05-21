"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFlightStore } from "@/store/flightStore";
import { useUserStore } from "@/store/userStore";
import { createClient } from "@/lib/supabase/client";
import { showToast } from "@/components/common/Toast";
import { Flight } from "@/types";
import { Clock, ArrowRight, Loader } from "lucide-react";

interface ResultsClientProps {
  initialFlights: Flight[];
  initialSearchQuery: {
    origin: string;
    destination: string;
    departureDate: string;
    passengerCount: number;
    class?: "economy" | "business" | "first";
  } | null;
}

export default function ResultsClient({
  initialFlights,
  initialSearchQuery,
}: ResultsClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const { searchQuery, setSearchQuery, setSelectedFlight, setCurrentBookingStep } = useFlightStore();
  const { isAuthenticated } = useUserStore();
  const activeSearchQuery = initialSearchQuery || searchQuery;
  const [flights, setFlights] = useState<Flight[]>(initialFlights);
  const [isLoading, setIsLoading] = useState(false);

  const fetchFlights = useCallback(async () => {
    if (!activeSearchQuery) {
      return;
    }

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("flights")
        .select("*")
        .eq("origin", activeSearchQuery.origin)
        .eq("destination", activeSearchQuery.destination)
        .gte("departs_at", activeSearchQuery.departureDate + "T00:00:00")
        .lt("departs_at", activeSearchQuery.departureDate + "T23:59:59")
        .order("departs_at", { ascending: true });

      if (error) throw error;
      setFlights(data as Flight[]);

      if (!data || data.length === 0) {
        showToast("No flights found for this route", "info");
      }
    } catch (error) {
      console.error("Error fetching flights:", error);
      showToast("Error loading flights. Please try again.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [activeSearchQuery, supabase]);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
    }

    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }

    if (!activeSearchQuery) {
      router.push("/");
      return;
    }

    if (initialFlights.length === 0) {
      fetchFlights();
    }
  }, [activeSearchQuery, fetchFlights, initialFlights.length, initialSearchQuery, isAuthenticated, router, setSearchQuery]);

  const handleSelectFlight = (flight: Flight) => {
    setSelectedFlight(flight);
    setCurrentBookingStep("seatSelection");
    router.push(`/search/flights/${flight.id}/seats`);
  };

  const calculateDuration = (departure: string, arrival: string) => {
    const start = new Date(departure);
    const end = new Date(arrival);
    const minutes = Math.floor((end.getTime() - start.getTime()) / 60000);
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {activeSearchQuery?.origin} → {activeSearchQuery?.destination}
              </h1>
              <p className="text-gray-600 mt-1">
                {new Date(activeSearchQuery?.departureDate || "").toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <button
              onClick={() => router.push("/")}
              className="btn-secondary"
            >
              Edit Search
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader size={32} className="animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading available flights...</p>
            </div>
          </div>
        ) : flights.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-lg text-gray-600 mb-4">No flights available for your search</p>
            <button
              onClick={() => router.push("/")}
              className="btn-primary"
            >
              Try Different Search
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {flights.map((flight) => (
              <div key={flight.id} className="card-hover p-6">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                  {/* Flight Info */}
                  <div>
                    <p className="font-bold text-lg text-gray-900">{flight.flight_no}</p>
                    <p className="text-sm text-gray-600">{flight.aircraft_type}</p>
                  </div>

                  {/* Times */}
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-2xl text-gray-900">
                          {new Date(flight.departs_at).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        <p className="text-xs text-gray-600">{flight.origin}</p>
                      </div>
                      <div className="flex-1 text-center">
                        <div className="flex items-center justify-center gap-2 text-gray-600 mb-1">
                          <Clock size={16} />
                          <span className="text-sm">
                            {calculateDuration(flight.departs_at, flight.arrives_at)}
                          </span>
                        </div>
                        <div className="h-0.5 bg-gray-300 w-full" />
                      </div>
                      <div>
                        <p className="font-bold text-2xl text-gray-900">
                          {new Date(flight.arrives_at).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                        <p className="text-xs text-gray-600">{flight.destination}</p>
                      </div>
                    </div>
                  </div>

                  {/* Price and Button */}
                  <div className="text-right">
                    <p className="text-3xl font-bold text-blue-600">
                      ${flight.base_price.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-600 mb-3">per person</p>
                    <button
                      onClick={() => handleSelectFlight(flight)}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                    >
                      Select
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
