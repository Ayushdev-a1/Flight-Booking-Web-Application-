"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFlightStore } from "@/store/flightStore";
import { useUserStore } from "@/store/userStore";
import { createClient } from "@/lib/supabase/client";
import { showToast } from "@/components/common/Toast";
import { Seat as SeatType, Flight } from "@/types";
import { ArrowLeft, Loader, AlertCircle } from "lucide-react";

interface SeatSelectionClientProps {
  flightId: string;
  initialFlight: Flight | null;
  initialSeats: SeatType[];
}

export default function SeatSelectionClient({
  flightId,
  initialFlight,
  initialSeats,
}: SeatSelectionClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const {
    selectedFlight,
    setSelectedFlight,
    setCurrentBookingStep,
    selectedSeat,
    setSelectedSeat,
    optimisticSeats,
    markSeatOptimistic,
    removeOptimisticSeat,
  } = useFlightStore();
  const { isAuthenticated } = useUserStore();
  const [flight, setFlight] = useState<Flight | null>(initialFlight || selectedFlight);
  const [seats, setSeats] = useState<SeatType[]>(initialSeats);
  const [isLoading, setIsLoading] = useState(!initialFlight);
  const [selectedSeatLocal, setSelectedSeatLocal] = useState<SeatType | null>(
    selectedSeat
  );

  const fetchFlightAndSeats = useCallback(async () => {
    try {
      setIsLoading(true);

      // Fetch flight details
      const { data: flightData, error: flightError } = await supabase
        .from("flights")
        .select("*")
        .eq("id", flightId)
        .single();

      if (flightError) throw flightError;
      setFlight(flightData as Flight);

      // Fetch seats
      const { data: seatsData, error: seatsError } = await supabase
        .from("seats")
        .select("*")
        .eq("flight_id", flightId)
        .order("seat_number", { ascending: true });

      if (seatsError) throw seatsError;
      setSeats(seatsData as SeatType[]);
    } catch (error) {
      console.error("Error fetching flight and seats:", error);
      showToast("Error loading flight details. Please try again.", "error");
      router.push("/search/results");
    } finally {
      setIsLoading(false);
    }
  }, [flightId, router, supabase]);

  const subscribeToSeats = useCallback(() => {
    supabase
      .channel(`flights:${flightId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "seats",
          filter: `flight_id=eq.${flightId}`,
        },
        (payload) => {
          if (payload.eventType === "UPDATE") {
            const updatedSeat = payload.new as SeatType;
            setSeats((prev) =>
              prev.map((s) => (s.id === updatedSeat.id ? updatedSeat : s))
            );
          }
        }
      )
      .subscribe();
  }, [flightId, supabase]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }

    if (!flightId) {
      router.push("/");
      return;
    }

    if (initialFlight) {
      setSelectedFlight(initialFlight);
    }

    if (!initialFlight) {
      fetchFlightAndSeats();
    }
    subscribeToSeats();

    return () => {
      supabase.removeAllChannels();
    };
  }, [fetchFlightAndSeats, flightId, initialFlight, isAuthenticated, router, setSelectedFlight, subscribeToSeats, supabase]);

  const handleSeatSelect = (seat: SeatType) => {
    if (!seat.is_available) {
      showToast("This seat is not available", "error");
      return;
    }

    if (selectedSeatLocal) {
      removeOptimisticSeat(selectedSeatLocal.id);
    }

    setSelectedSeatLocal(seat);
    setSelectedSeat(seat);
    markSeatOptimistic(seat.id);
  };

  const handleContinue = () => {
    if (!selectedSeatLocal) {
      showToast("Please select a seat", "error");
      return;
    }

    setCurrentBookingStep("passengerDetails");
    router.push(`/search/flights/${flightId}/passengers`);
  };

  const getSeatClass = (seatClass: string): string => {
    switch (seatClass) {
      case "first":
        return "First Class";
      case "business":
        return "Business Class";
      default:
        return "Economy Class";
    }
  };

  const groupedSeats = {
    economy: seats.filter((s) => s.class === "economy"),
    business: seats.filter((s) => s.class === "business"),
    first: seats.filter((s) => s.class === "first"),
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft size={20} />
            Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Select Your Seat</h1>
          {flight && (
            <p className="text-gray-600 mt-2">
              Flight {flight.flight_no} - {flight.origin} to {flight.destination}
            </p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader size={32} className="animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading seat map...</p>
            </div>
          </div>
        ) : (
          <div className="lg:grid lg:grid-cols-4 gap-8">
            {/* Seat Map */}
            <div className="lg:col-span-3">
              <div className="card p-8 overflow-x-auto">
                {/* Front Indicator */}
                <div className="text-center mb-8">
                  <p className="text-gray-600 font-medium">✈ Front of Aircraft</p>
                </div>

                {/* First Class */}
                {groupedSeats.first.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 pb-3 border-b border-gray-200">
                      First Class - ${(flight?.base_price || 0) + 300}/person
                    </h3>
                    <SeatGrid seats={groupedSeats.first} onSelect={handleSeatSelect} selectedSeat={selectedSeatLocal} optimisticSeats={optimisticSeats} />
                  </div>
                )}

                {/* Business Class */}
                {groupedSeats.business.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 pb-3 border-b border-gray-200">
                      Business Class - ${(flight?.base_price || 0) + 150}/person
                    </h3>
                    <SeatGrid seats={groupedSeats.business} onSelect={handleSeatSelect} selectedSeat={selectedSeatLocal} optimisticSeats={optimisticSeats} />
                  </div>
                )}

                {/* Economy Class */}
                {groupedSeats.economy.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-lg font-bold text-gray-900 mb-4 pb-3 border-b border-gray-200">
                      Economy Class - ${flight?.base_price || 0}/person
                    </h3>
                    <SeatGrid seats={groupedSeats.economy} onSelect={handleSeatSelect} selectedSeat={selectedSeatLocal} optimisticSeats={optimisticSeats} />
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 mt-8 lg:mt-0">
              {/* Legend */}
              <div className="card p-6 mb-6">
                <h3 className="font-bold text-gray-900 mb-4">Legend</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-green-100 rounded border border-green-300" />
                    <span className="text-sm text-gray-600">Available</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-green-500 rounded border border-green-600" />
                    <span className="text-sm text-gray-600">Selected</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-gray-300 rounded border border-gray-400" />
                    <span className="text-sm text-gray-600">Unavailable</span>
                  </div>
                </div>
              </div>

              {/* Selected Seat Info */}
              {selectedSeatLocal ? (
                <div className="card p-6 mb-6 bg-green-50 border border-green-200">
                  <h3 className="font-bold text-gray-900 mb-3">Selected Seat</h3>
                  <p className="text-2xl font-bold text-green-600 mb-2">
                    {selectedSeatLocal.seat_number}
                  </p>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p>Class: {getSeatClass(selectedSeatLocal.class)}</p>
                    <p>
                      Price: $
                      {selectedSeatLocal.extra_fee + (flight?.base_price || 0)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="card p-6 mb-6 bg-yellow-50 border border-yellow-200">
                  <div className="flex gap-3">
                    <AlertCircle size={20} className="text-yellow-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-yellow-800">
                      Please select a seat to continue
                    </p>
                  </div>
                </div>
              )}

              {/* Continue Button */}
              <button
                onClick={() => {
                  if (selectedSeatLocal) {
                    removeOptimisticSeat(selectedSeatLocal.id);
                  }

                  handleContinue();
                }}
                disabled={!selectedSeatLocal}
                className={`btn-primary w-full ${!selectedSeatLocal ? "btn-disabled" : ""}`}
              >
                Continue to Passenger Details
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Seat Grid Component
function SeatGrid({
  seats,
  onSelect,
  selectedSeat,
  optimisticSeats,
}: {
  seats: SeatType[];
  onSelect: (seat: SeatType) => void;
  selectedSeat: SeatType | null;
  optimisticSeats: Set<string>;
}) {
  // Group seats by row
  const seatsByRow: { [key: string]: SeatType[] } = {};
  seats.forEach((seat) => {
    const rowNum = seat.seat_number.replace(/[A-Z]/g, "");
    if (!seatsByRow[rowNum]) seatsByRow[rowNum] = [];
    seatsByRow[rowNum].push(seat);
  });

  return (
    <div className="space-y-3">
      {Object.keys(seatsByRow)
        .sort((a, b) => parseInt(a) - parseInt(b))
        .map((row) => (
          <div key={row} className="flex items-center gap-2">
            <span className="w-8 text-sm font-medium text-gray-600">{row}</span>
            <div className="flex gap-2">
              {seatsByRow[row]
                .sort((a, b) => a.seat_number.localeCompare(b.seat_number))
                .map((seat) => (
                  <button
                    key={seat.id}
                    onClick={() => onSelect(seat)}
                    disabled={!seat.is_available}
                    title={`${seat.seat_number} - ${seat.class} class - $${seat.extra_fee.toFixed(2)} extra fee`}
                    className={`w-8 h-8 rounded text-xs font-medium transition-all ${
                      !seat.is_available
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : selectedSeat?.id === seat.id || optimisticSeats.has(seat.id)
                          ? "bg-green-500 text-white"
                          : "bg-green-100 hover:bg-green-200 text-gray-900"
                    }`}
                  >
                    {seat.seat_number.replace(/^\d+/, "")}
                  </button>
                ))}
            </div>
          </div>
        ))}
    </div>
  );
}
