"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFlightStore } from "@/store/flightStore";
import { useUserStore } from "@/store/userStore";
import { showToast } from "@/components/common/Toast";
import { Calendar, Users, MapPin } from "lucide-react";
import Link from "next/link";

export default function SearchPage() {
  const router = useRouter();
  const { isAuthenticated } = useUserStore();
  const { setSearchQuery, setCurrentBookingStep } = useFlightStore();

  const [formData, setFormData] = useState({
    origin: "",
    destination: "",
    departureDate: "",
    passengerCount: 1,
    class: "economy",
  });

  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "passengerCount" ? parseInt(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.origin.trim()) {
      showToast("Please select an origin city", "error");
      return;
    }
    if (!formData.destination.trim()) {
      showToast("Please select a destination city", "error");
      return;
    }
    if (!formData.departureDate) {
      showToast("Please select a departure date", "error");
      return;
    }
    if (formData.origin === formData.destination) {
      showToast("Origin and destination cannot be the same", "error");
      return;
    }

    if (!isAuthenticated) {
      showToast("Please login to continue booking", "info");
      router.push("/auth/login");
      return;
    }

    try {
      setIsLoading(true);
      setSearchQuery({
        origin: formData.origin,
        destination: formData.destination,
        departureDate: formData.departureDate,
        passengerCount: formData.passengerCount,
        class: formData.class as "economy" | "business" | "first",
      });
      setCurrentBookingStep("results");
      const params = new URLSearchParams({
        origin: formData.origin,
        destination: formData.destination,
        departureDate: formData.departureDate,
        passengerCount: String(formData.passengerCount),
        class: formData.class,
      });
      router.push(`/search/results?${params.toString()}`);
    } catch (error) {
      console.error("Search error:", error);
      showToast("Error searching flights. Please try again.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const popularRoutes = [
    { origin: "NYC", destination: "LAX", label: "New York → Los Angeles" },
    { origin: "NYC", destination: "LHR", label: "New York → London" },
    { origin: "LAX", destination: "NRT", label: "Los Angeles → Tokyo" },
    { origin: "LHR", destination: "CDG", label: "London → Paris" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-600 to-blue-400 text-white">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 sm:pt-20 sm:pb-32">
        <h1 className="text-4xl sm:text-5xl font-bold mb-4 text-center">
          Find and Book Your Flight
        </h1>
        <p className="text-xl text-blue-100 text-center mb-12">
          Search millions of flights at the best prices
        </p>

        {/* Search Form */} 
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-2xl p-8 text-gray-900 -mt-10 relative z-10"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            {/* Origin */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin size={16} className="inline mr-2" />
                From
              </label>
              <select
                name="origin"
                value={formData.origin}
                onChange={handleChange}
                className="input"
                required
              >
                <option value="">Select origin</option>
                <option value="NYC">New York (NYC)</option>
                <option value="LAX">Los Angeles (LAX)</option>
                <option value="LHR">London (LHR)</option>
                <option value="CDG">Paris (CDG)</option>
                <option value="NRT">Tokyo (NRT)</option>
              </select>
            </div>

            {/* Destination */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin size={16} className="inline mr-2" />
                To
              </label>
              <select
                name="destination"
                value={formData.destination}
                onChange={handleChange}
                className="input"
                required
              >
                <option value="">Select destination</option>
                <option value="NYC">New York (NYC)</option>
                <option value="LAX">Los Angeles (LAX)</option>
                <option value="LHR">London (LHR)</option>
                <option value="CDG">Paris (CDG)</option>
                <option value="NRT">Tokyo (NRT)</option>
              </select>
            </div>

            {/* Departure Date */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar size={16} className="inline mr-2" />
                Depart
              </label>
              <input
                type="date"
                name="departureDate"
                value={formData.departureDate}
                onChange={handleChange}
                className="input"
                required
                min={new Date().toISOString().split("T")[0]}
              />
            </div>

            {/* Passengers */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Users size={16} className="inline mr-2" />
                Passengers
              </label>
              <select
                name="passengerCount"
                value={formData.passengerCount}
                onChange={handleChange}
                className="input"
              >
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? "Passenger" : "Passengers"}
                  </option>
                ))}
              </select>
            </div>

            {/* Class */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Class
              </label>
              <select
                name="class"
                value={formData.class}
                onChange={handleChange}
                className="input"
              >
                <option value="economy">Economy</option>
                <option value="business">Business</option>
                <option value="first">First</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full lg:h-12 text-lg"
          >
            {isLoading ? "Searching..." : "Search Flights"}
          </button>
        </form>
      </div>

      {/* Popular Routes */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-3xl font-bold mb-8">Popular Routes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {popularRoutes.map((route) => (
            <button
              key={`${route.origin}-${route.destination}`}
              onClick={() => {
                setFormData((prev) => ({
                  ...prev,
                  origin: route.origin,
                  destination: route.destination,
                  departureDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
                    .toISOString()
                    .split("T")[0],
                }));
              }}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-6 text-center transition-all"
            >
              <p className="font-semibold">{route.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Info Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white bg-opacity-10 rounded-lg p-6">
            <div className="text-3xl font-bold mb-2">✓</div>
            <h3 className="font-semibold mb-2">Best Prices</h3>
            <p className="text-blue-100">Find the lowest fares across all airlines</p>
          </div>
          <div className="bg-white bg-opacity-10 rounded-lg p-6">
            <div className="text-3xl font-bold mb-2">🔒</div>
            <h3 className="font-semibold mb-2">Secure Booking</h3>
            <p className="text-blue-100">Your data is encrypted and protected</p>
          </div>
          <div className="bg-white bg-opacity-10 rounded-lg p-6">
            <div className="text-3xl font-bold mb-2">⚡</div>
            <h3 className="font-semibold mb-2">Instant Confirmation</h3>
            <p className="text-blue-100">Get your PNR code immediately</p>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      {!isAuthenticated && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="bg-white bg-opacity-10 rounded-lg p-8 text-center">
            <h3 className="text-2xl font-bold mb-4">Ready to book your flight?</h3>
            <p className="text-blue-100 mb-6">Sign in to your account or create a new one to get started</p>
            <Link href="/auth/login" className="btn-primary inline-block">
              Sign In / Create Account
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
