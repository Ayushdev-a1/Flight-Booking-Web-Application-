"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUserStore } from "@/store/userStore";
import { showToast } from "@/components/common/Toast";
import { BookingDetails } from "@/types";
import Link from "next/link";
import { CheckCircle, Download, Share2, Loader } from "lucide-react";

export default function ConfirmationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("booking_id");
  const supabase = createClient();
  const { user } = useUserStore();

  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchBookingDetails = useCallback(async () => {
    if (!bookingId || !user) {
      return;
    }

    try {
      setIsLoading(true);

      const { data: bookingData, error: bookingError } = await supabase
        .from("bookings")
        .select(
          `
          *,
          flight:flights(*),
          seat:seats(*),
          passengers(*)
        `
        )
        .eq("id", bookingId)
        .eq("user_id", user.id)
        .single();

      if (bookingError) throw bookingError;
      setBooking(bookingData as BookingDetails);
    } catch (error) {
      console.error("Error fetching booking:", error);
      showToast("Error loading booking details. Please try again.", "error");
      router.push("/bookings");
    } finally {
      setIsLoading(false);
    }
  }, [bookingId, router, supabase, user]);

  useEffect(() => {
    if (!bookingId || !user) {
      router.push("/");
      return;
    }

    fetchBookingDetails();
  }, [bookingId, fetchBookingDetails, router, user]);

  const handleDownloadBooking = () => {
    if (!booking) return;

    const bookingText = `
FLIGHT BOOKING CONFIRMATION
============================

Booking Reference: ${booking.pnr_code}
Booking ID: ${booking.id}

Flight Details:
- Flight: ${booking.flight?.flight_no}
- From: ${booking.flight?.origin}
- To: ${booking.flight?.destination}
- Departure: ${new Date(booking.flight?.departs_at || "").toLocaleString()}
- Arrival: ${new Date(booking.flight?.arrives_at || "").toLocaleString()}

Passenger Details:
${booking.passengers?.map((p) => `- ${p.full_name} (${p.passport_no})`).join("\n")}

Seat Information:
- Seat Number: ${booking.seat?.seat_number}
- Class: ${booking.seat?.class}

Price Summary:
- Base Price: $${booking.flight?.base_price}
- Seat Upgrade: $${booking.seat?.extra_fee}
- Total Price: $${booking.total_price}

Booking Status: ${booking.status}
Booked On: ${new Date(booking.booked_at).toLocaleString()}

Please keep this confirmation for your records.
    `;

    const element = document.createElement("a");
    element.setAttribute("href", "data:text/plain;charset=utf-8," + encodeURIComponent(bookingText));
    element.setAttribute("download", `booking-${booking.pnr_code}.txt`);
    element.style.display = "none";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleShare = async () => {
    if (!booking) return;

    const shareText = `I just booked a flight! Check out my confirmation: PNR Code: ${booking.pnr_code}`;

    if (navigator.share) {
      navigator.share({
        title: "Flight Booking Confirmation",
        text: shareText,
        url: window.location.href,
      });
    } else {
      // Fallback: Copy to clipboard
      navigator.clipboard.writeText(shareText);
      showToast("Booking details copied to clipboard", "success");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader size={32} className="animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading booking confirmation...</p>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-lg text-gray-600 mb-4">Booking not found</p>
          <Link href="/" className="btn-primary inline-block">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Success Banner */}
      <div className="bg-green-50 border-b border-green-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-start gap-4">
            <CheckCircle size={32} className="text-green-600 flex-shrink-0 mt-1" />
            <div>
              <h1 className="text-3xl font-bold text-green-900">Booking Confirmed!</h1>
              <p className="text-green-700 mt-1">Your flight is now booked. Please save your booking reference.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* PNR Code */}
        <div className="card p-8 mb-8 text-center">
          <p className="text-gray-600 text-sm mb-2">YOUR BOOKING REFERENCE</p>
          <p className="text-5xl font-bold text-blue-600 font-mono mb-4">{booking.pnr_code}</p>
          <p className="text-gray-600">Save this code for check-in and booking management</p>
        </div>

        {/* Main Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Flight Details */}
          <div className="lg:col-span-2 card p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Flight Details</h2>

            {/* Flight Number and Route */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 pb-8 border-b border-gray-200">
              <div>
                <p className="text-xs text-gray-600 mb-1 font-medium">Flight Number</p>
                <p className="text-2xl font-bold text-gray-900">{booking.flight?.flight_no}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1 font-medium">Aircraft</p>
                <p className="text-xl font-semibold text-gray-900">{booking.flight?.aircraft_type}</p>
              </div>
            </div>

            {/* Departure and Arrival */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 pb-8 border-b border-gray-200">
              <div>
                <p className="text-xs text-gray-600 mb-1 font-medium">Departure</p>
                <p className="text-xl font-semibold text-gray-900">
                  {new Date(booking.flight?.departs_at || "").toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 mt-1">{booking.flight?.origin}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1 font-medium">Arrival</p>
                <p className="text-xl font-semibold text-gray-900">
                  {new Date(booking.flight?.arrives_at || "").toLocaleString()}
                </p>
                <p className="text-sm text-gray-600 mt-1">{booking.flight?.destination}</p>
              </div>
            </div>

            {/* Seat Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-gray-600 mb-1 font-medium">Seat Number</p>
                <p className="text-3xl font-bold text-blue-600">{booking.seat?.seat_number}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600 mb-1 font-medium">Class</p>
                <p className="text-xl font-semibold text-gray-900 capitalize">
                  {booking.seat?.class} Class
                </p>
              </div>
            </div>
          </div>

          {/* Passenger Details */}
          <div className="card p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Passengers</h2>
            <div className="space-y-4">
              {booking.passengers?.map((passenger) => (
                <div key={passenger.id} className="pb-4 border-b border-gray-200 last:border-b-0">
                  <p className="font-semibold text-gray-900">{passenger.full_name}</p>
                  <p className="text-sm text-gray-600">Passport: {passenger.passport_no}</p>
                  <p className="text-sm text-gray-600">
                    DOB: {new Date(passenger.dob).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Price Summary */}
        <div className="card p-8 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Price Summary</h2>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Base Fare:</span>
              <span className="font-medium">${booking.flight?.base_price.toFixed(2)}</span>
            </div>
            {booking.seat?.extra_fee ? (
              <div className="flex justify-between">
                <span className="text-gray-600">Seat Upgrade ({booking.seat?.class}):</span>
                <span className="font-medium">+${booking.seat?.extra_fee.toFixed(2)}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-lg font-bold pt-3 border-t border-gray-200">
              <span>Total Amount</span>
              <span className="text-blue-600">${booking.total_price.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Important Info */}
        <div className="card p-8 bg-blue-50 border border-blue-200 mb-8">
          <h3 className="font-bold text-blue-900 mb-3">Important Information</h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>✓ Check-in opens 24 hours before departure</li>
            <li>✓ Arrive at the airport 3 hours before departure</li>
            <li>✓ Carry a valid passport and visa (if required)</li>
            <li>✓ Cancellation must be done 2+ hours before departure</li>
            <li>✓ A confirmation email has been sent to {user?.email}</li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <button
            onClick={handleDownloadBooking}
            className="btn-secondary flex items-center justify-center gap-2 flex-1"
          >
            <Download size={18} />
            Download Booking
          </button>
          <button
            onClick={handleShare}
            className="btn-secondary flex items-center justify-center gap-2 flex-1"
          >
            <Share2 size={18} />
            Share
          </button>
          <Link href="/bookings" className="btn-primary flex items-center justify-center gap-2 flex-1">
            View My Bookings
          </Link>
        </div>

        {/* Return Home */}
        <div className="text-center">
          <Link href="/" className="text-blue-600 hover:text-blue-700 font-medium">
            ← Search for another flight
          </Link>
        </div>
      </div>
    </div>
  );
}
