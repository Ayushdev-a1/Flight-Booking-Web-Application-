
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { readCachedBookings, writeCachedBookings } from "@/lib/bookings/offlineCache";
import { useFlightStore } from "@/store/flightStore";
import { useUserStore } from "@/store/userStore";
import { showToast } from "@/components/common/Toast";
import type { BookingDetails, Flight } from "@/types";
import { AlertCircle, Calendar, MapPin, Users, Loader, Trash2, RefreshCw } from "lucide-react";
import Link from "next/link";

interface BookingsClientProps {
  initialBookings: BookingDetails[];
  hasServerSession: boolean;
}

export default function BookingsClient({
  initialBookings,
  hasServerSession,
}: BookingsClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const { isAuthenticated, user, cachedBookings, setCachedBookings } = useUserStore();
  const resetFlightStore = useFlightStore((state) => state.resetStore);
  const [isLoading, setIsLoading] = useState(initialBookings.length === 0);
  const [selectedBooking, setSelectedBooking] = useState<BookingDetails | null>(null);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [rescheduleFlights, setRescheduleFlights] = useState<Flight[]>([]);
  const [selectedNewFlight, setSelectedNewFlight] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchBookings = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      const { data, error } = await supabase
        .from("bookings")
        .select(
          `
          *,
          flight:flights(*),
          seat:seats(*),
          passengers(*)
        `
        )
        .eq("user_id", user!.id)
        .order("booked_at", { ascending: false });

      if (error) throw error;
      const bookings = data as BookingDetails[];
      setCachedBookings(bookings);
      writeCachedBookings(user.id, bookings);
    } catch (error) {
      console.error("Error fetching bookings:", error);
      const offlineBookings = readCachedBookings(user.id);
      setCachedBookings(offlineBookings);
      showToast(
        offlineBookings.length > 0
          ? "Showing cached bookings while offline."
          : "Error loading bookings. Please try again.",
        offlineBookings.length > 0 ? "info" : "error"
      );
    } finally {
      setIsLoading(false);
    }
  }, [setCachedBookings, supabase, user]);

  useEffect(() => {
    if (initialBookings.length > 0) {
      setCachedBookings(initialBookings);
      if (user?.id) {
        writeCachedBookings(user.id, initialBookings);
      }
    }

    if (!isAuthenticated && !hasServerSession) {
      router.push("/auth/login");
      return;
    }

    if (initialBookings.length === 0) {
      fetchBookings();
    }
  }, [fetchBookings, hasServerSession, initialBookings, isAuthenticated, router, setCachedBookings, user?.id]);

  const handleReschedule = async (booking: BookingDetails) => {
    setSelectedBooking(booking);
    setShowRescheduleModal(true);

    // Fetch available flights on the same route
    try {
      const { data, error } = await supabase
        .from("flights")
        .select("*")
        .eq("origin", booking.flight?.origin)
        .eq("destination", booking.flight?.destination)
        .gt("departs_at", new Date().toISOString())
        .neq("id", booking.flight?.id)
        .order("departs_at", { ascending: true });

      if (error) throw error;
      setRescheduleFlights(data || []);
    } catch (error) {
      console.error("Error fetching alternative flights:", error);
      showToast("Error loading alternative flights", "error");
    }
  };

  const handleCancel = (booking: BookingDetails) => {
    setSelectedBooking(booking);
    setShowCancelModal(true);
  };

  const confirmReschedule = async () => {
    if (!selectedBooking || !selectedNewFlight) {
      showToast("Please select a new flight", "error");
      return;
    }

    try {
      setIsProcessing(true);

      // Get available seat on the new flight
      const { data: availableSeats, error: seatsError } = await supabase
        .from("seats")
        .select("*")
        .eq("flight_id", selectedNewFlight)
        .eq("is_available", true)
        .limit(1);

      if (seatsError || !availableSeats || availableSeats.length === 0) {
        showToast("No available seats on the new flight", "error");
        return;
      }

      const newSeat = availableSeats[0];

      // Call the reschedule RPC
      const { data, error } = await supabase
        .rpc("reschedule_booking", {
          p_booking_id: selectedBooking.id,
          p_new_flight_id: selectedNewFlight,
          p_new_seat_id: newSeat.id,
        });

      if (error) {
        showToast(error.message || "Error rescheduling booking", "error");
        return;
      }

      if (!data.success) {
        showToast(data.error || "Error rescheduling booking", "error");
        return;
      }

      showToast("Booking rescheduled successfully!", "success");
      setShowRescheduleModal(false);
      fetchBookings();
    } catch (error) {
      console.error("Reschedule error:", error);
      showToast("Error rescheduling booking. Please try again.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmCancel = async () => {
    if (!selectedBooking) return;

    try {
      setIsProcessing(true);

      const { data, error } = await supabase
        .rpc("cancel_booking_with_check", {
          p_booking_id: selectedBooking.id,
        });

      if (error) {
        showToast(error.message || "Error cancelling booking", "error");
        return;
      }

      if (!data.success) {
        showToast(data.error || "Error cancelling booking", "error");
        return;
      }

      showToast("Booking cancelled successfully!", "success");
      resetFlightStore();
      setShowCancelModal(false);
      fetchBookings();
    } catch (error) {
      console.error("Cancel error:", error);
      showToast("Error cancelling booking. Please try again.", "error");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isAuthenticated && !hasServerSession) {
    return null;
  }

  const statusBadgeColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "badge-success";
      case "rescheduled":
        return "badge-info";
      case "cancelled":
        return "badge-danger";
      default:
        return "badge-info";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-3xl font-bold text-gray-900">My Bookings</h1>
            <button
              onClick={fetchBookings}
              className="btn-secondary flex items-center gap-2"
              disabled={isLoading}
            >
              <RefreshCw size={16} />
              Refresh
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
              <p className="text-gray-600">Loading your bookings...</p>
            </div>
          </div>
        ) : cachedBookings.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-lg text-gray-600 mb-4">You haven&apos;t booked any flights yet</p>
            <Link href="/" className="btn-primary inline-block">
              Search for Flights
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {cachedBookings.map((booking) => (
              <div key={booking.id} className="card p-6 hover:shadow-md transition-shadow">
                {/* Status Badge */}
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
                        ✈
                      </div>
                      <div>
                        <p className="font-bold text-lg text-gray-900">{booking.flight?.flight_no}</p>
                        <p className="text-sm text-gray-600">PNR: {booking.pnr_code}</p>
                      </div>
                    </div>
                  </div>
                  <span className={`badge ${statusBadgeColor(booking.status)} capitalize`}>
                    {booking.status}
                  </span>
                </div>

                {/* Booking Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 pb-6 border-b border-gray-200">
                  {/* Route */}
                  <div>
                    <p className="text-xs text-gray-600 mb-1 font-medium">
                      <MapPin size={14} className="inline mr-1" />
                      Route
                    </p>
                    <p className="font-semibold text-gray-900">
                      {booking.flight?.origin} → {booking.flight?.destination}
                    </p>
                  </div>

                  {/* Departure */}
                  <div>
                    <p className="text-xs text-gray-600 mb-1 font-medium">
                      <Calendar size={14} className="inline mr-1" />
                      Departure
                    </p>
                    <p className="font-semibold text-gray-900">
                      {new Date(booking.flight?.departs_at || "").toLocaleDateString()}
                    </p>
                    <p className="text-xs text-gray-600">
                      {new Date(booking.flight?.departs_at || "").toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  {/* Seat */}
                  <div>
                    <p className="text-xs text-gray-600 mb-1 font-medium">Seat</p>
                    <p className="text-2xl font-bold text-blue-600">{booking.seat?.seat_number}</p>
                  </div>

                  {/* Passengers */}
                  <div>
                    <p className="text-xs text-gray-600 mb-1 font-medium">
                      <Users size={14} className="inline mr-1" />
                      Passengers
                    </p>
                    <div className="space-y-1">
                      {booking.passengers?.map((p) => (
                        <p key={p.id} className="text-sm font-medium text-gray-900">
                          {p.full_name}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                {booking.status !== "cancelled" && (
                  <div className="flex flex-col sm:flex-row gap-3">
                    {new Date(booking.flight?.departs_at || "") > new Date() && (
                      <>
                        <button
                          onClick={() => handleReschedule(booking)}
                          className="btn-secondary flex items-center justify-center gap-2 flex-1"
                        >
                          <RefreshCw size={16} />
                          Reschedule
                        </button>
                        <button
                          onClick={() => handleCancel(booking)}
                          className="btn-danger flex items-center justify-center gap-2 flex-1"
                        >
                          <Trash2 size={16} />
                          Cancel
                        </button>
                      </>
                    )}
                    {new Date(booking.flight?.departs_at || "") <= new Date() && (
                      <p className="text-sm text-gray-600">Flight has departed</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedBooking && (
        <Modal
          title="Reschedule Flight"
          onClose={() => {
            setShowRescheduleModal(false);
            setSelectedNewFlight("");
          }}
          onConfirm={confirmReschedule}
          isLoading={isProcessing}
        >
          {rescheduleFlights.length === 0 ? (
            <p className="text-gray-600">No alternative flights available for this route</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {rescheduleFlights.map((flight) => (
                <label
                  key={flight.id}
                  className="flex items-center p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50"
                  style={{
                    borderColor: selectedNewFlight === flight.id ? "#0066ff" : "#e5e7eb",
                    backgroundColor:
                      selectedNewFlight === flight.id ? "#f0f7ff" : "transparent",
                  }}
                >
                  <input
                    type="radio"
                    name="flight"
                    value={flight.id}
                    checked={selectedNewFlight === flight.id}
                    onChange={(e) => setSelectedNewFlight(e.target.value)}
                    className="w-4 h-4 mr-3"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{flight.flight_no}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(flight.departs_at).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      ${flight.base_price} per person
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </Modal>
      )}

      {/* Cancel Modal */}
      {showCancelModal && selectedBooking && (
        <Modal
          title="Cancel Booking"
          onClose={() => setShowCancelModal(false)}
          onConfirm={confirmCancel}
          isLoading={isProcessing}
          confirmText="Cancel Booking"
          isDangerous
        >
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
              <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">
                Cancellations within 2 hours of departure are not allowed. Once cancelled, this action cannot be undone.
              </p>
            </div>
            <p className="text-gray-600">
              Are you sure you want to cancel booking <strong>{selectedBooking.pnr_code}</strong>?
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Modal Component
function Modal({
  title,
  onClose,
  onConfirm,
  isLoading,
  children,
  confirmText = "Confirm",
  isDangerous = false,
}: {
  title: string;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  children: React.ReactNode;
  confirmText?: string;
  isDangerous?: boolean;
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">{title}</h2>
        <div className="mb-6">{children}</div>
        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1" disabled={isLoading}>
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`flex-1 ${isDangerous ? "btn-danger" : "btn-primary"} ${isLoading ? "flex items-center justify-center gap-2" : ""}`}
          >
            {isLoading ? (
              <>
                <Loader size={16} className="animate-spin" />
                Processing...
              </>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
