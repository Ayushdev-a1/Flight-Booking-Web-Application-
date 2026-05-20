"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useFlightStore } from "@/store/flightStore";
import { useUserStore } from "@/store/userStore";
import { createClient } from "@/lib/supabase/client";
import { showToast } from "@/components/common/Toast";
import { ArrowLeft, Loader, User } from "lucide-react";

interface PassengerData {
  full_name: string;
  passport_no: string;
  nationality: string;
  dob: string;
}

export default function PassengerDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const flightId = params.id as string;
  const supabase = createClient();

  const { selectedFlight, selectedSeat, passengerFormData, setPassengerFormData, setCurrentBookingStep } =
    useFlightStore();
  const { isAuthenticated, user } = useUserStore();
  const [isLoading, setIsLoading] = useState(false);
  const [passengerData, setPassengerData] = useState<PassengerData>({
    full_name: (passengerFormData?.full_name as string) || "",
    passport_no: (passengerFormData?.passport_no as string) || "",
    nationality: (passengerFormData?.nationality as string) || "",
    dob: (passengerFormData?.dob as string) || "",
  });

  if (!isAuthenticated || !selectedFlight || !selectedSeat || !user) {
    return null;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setPassengerData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!passengerData.full_name.trim()) {
      showToast("Please enter passenger name", "error");
      return;
    }
    if (!passengerData.passport_no.trim()) {
      showToast("Please enter passport number", "error");
      return;
    }
    if (!passengerData.nationality.trim()) {
      showToast("Please select nationality", "error");
      return;
    }
    if (!passengerData.dob) {
      showToast("Please enter date of birth", "error");
      return;
    }

    try {
      setIsLoading(true);

      // Save form data to store (excluding passport for security)
      setPassengerFormData({
        full_name: passengerData.full_name,
        nationality: passengerData.nationality,
        dob: passengerData.dob,
      });

      // Calculate total price
      const totalPrice =
        (selectedFlight.base_price || 0) + (selectedSeat.extra_fee || 0);

      // Call the RPC function to lock seat and create booking
      const { data, error } = await supabase
        .rpc("lock_seat_and_create_booking", {
          p_user_id: user.id,
          p_flight_id: selectedFlight.id,
          p_seat_id: selectedSeat.id,
          p_total_price: totalPrice,
          p_passenger_name: passengerData.full_name,
          p_passport_no: passengerData.passport_no,
          p_nationality: passengerData.nationality,
          p_dob: passengerData.dob,
        });

      if (error) {
        showToast(error.message || "Error creating booking", "error");
        return;
      }

      if (!data.success) {
        showToast(data.error || "Error creating booking", "error");
        return;
      }

      // Navigate to confirmation page
      setCurrentBookingStep("confirmation");
      router.push(`/search/flights/${flightId}/confirmation?booking_id=${data.booking_id}`);
    } catch (error) {
      console.error("Booking error:", error);
      showToast("Error creating booking. Please try again.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const nationalities = [
    { code: "IN", name: "India" },
    { code: "US", name: "United States" },
    { code: "UK", name: "United Kingdom" },
    { code: "AU", name: "Australia" },
    { code: "CA", name: "Canada" },
    { code: "JP", name: "Japan" },
    { code: "DE", name: "Germany" },
    { code: "FR", name: "France" },
    { code: "SG", name: "Singapore" },
    // Add more nationalities as needed
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft size={20} />
            Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Passenger Details</h1>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="card p-8 space-y-6">
              {/* Full Name */}
              <div>
                <label htmlFor="full_name" className="block text-sm font-medium text-gray-700 mb-2">
                  <User size={16} className="inline mr-2" />
                  Full Name (as in passport)
                </label>
                <input
                  id="full_name"
                  type="text"
                  name="full_name"
                  value={passengerData.full_name}
                  onChange={handleChange}
                  className="input"
                  placeholder="John Doe"
                  disabled={isLoading}
                  required
                />
              </div>

              {/* Passport Number */}
              <div>
                <label htmlFor="passport_no" className="block text-sm font-medium text-gray-700 mb-2">
                  Passport Number
                </label>
                <input
                  id="passport_no"
                  type="text"
                  name="passport_no"
                  value={passengerData.passport_no}
                  onChange={handleChange}
                  className="input"
                  placeholder="AB1234567"
                  disabled={isLoading}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">This information is encrypted and secure</p>
              </div>

              {/* Nationality */}
              <div>
                <label htmlFor="nationality" className="block text-sm font-medium text-gray-700 mb-2">
                  Nationality
                </label>
                <select
                  id="nationality"
                  name="nationality"
                  value={passengerData.nationality}
                  onChange={handleChange}
                  className="input"
                  disabled={isLoading}
                  required
                >
                  <option value="">Select nationality</option>
                  {nationalities.map((nat) => (
                    <option key={nat.code} value={nat.code}>
                      {nat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date of Birth */}
              <div>
                <label htmlFor="dob" className="block text-sm font-medium text-gray-700 mb-2">
                  Date of Birth
                </label>
                <input
                  id="dob"
                  type="date"
                  name="dob"
                  value={passengerData.dob}
                  onChange={handleChange}
                  className="input"
                  disabled={isLoading}
                  required
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`btn-primary w-full ${isLoading ? "flex items-center justify-center gap-2" : ""}`}
              >
                {isLoading ? (
                  <>
                    <Loader size={18} className="animate-spin" />
                    Creating Booking...
                  </>
                ) : (
                  "Continue to Confirmation"
                )}
              </button>
            </form>
          </div>

          {/* Booking Summary */}
          <div className="lg:col-span-1">
            <div className="card p-6 sticky top-28">
              <h3 className="font-bold text-gray-900 mb-6">Booking Summary</h3>

              {/* Flight Info */}
              <div className="space-y-4 mb-6 pb-6 border-b border-gray-200">
                <div>
                  <p className="text-xs text-gray-600">Flight</p>
                  <p className="font-semibold text-gray-900">{selectedFlight.flight_no}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Route</p>
                  <p className="font-semibold text-gray-900">
                    {selectedFlight.origin} → {selectedFlight.destination}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Departure</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(selectedFlight.departs_at).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Seat Info */}
              <div className="space-y-4 mb-6 pb-6 border-b border-gray-200">
                <div>
                  <p className="text-xs text-gray-600">Seat</p>
                  <p className="text-2xl font-bold text-blue-600">{selectedSeat.seat_number}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Class</p>
                  <p className="font-semibold text-gray-900">
                    {selectedSeat.class.charAt(0).toUpperCase() + selectedSeat.class.slice(1)}
                  </p>
                </div>
              </div>

              {/* Price */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Base Price:</span>
                  <span className="font-medium">${selectedFlight.base_price.toFixed(2)}</span>
                </div>
                {selectedSeat.extra_fee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Seat Upgrade:</span>
                    <span className="font-medium">${selectedSeat.extra_fee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold pt-3 border-t border-gray-200">
                  <span>Total:</span>
                  <span className="text-blue-600">
                    ${(selectedFlight.base_price + selectedSeat.extra_fee).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
