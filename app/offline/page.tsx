"use client";

import Link from "next/link";
import { Wifi, Home } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="mb-6">
          <Wifi size={64} className="mx-auto text-gray-300 opacity-50" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">You&apos;re Offline</h1>
        <p className="text-gray-600 mb-6">
          It looks like you&apos;ve lost your internet connection. Some features may be limited.
        </p>

        {/* Features Available Offline */}
        <div className="bg-blue-50 rounded-lg p-4 mb-6 text-left">
          <p className="text-sm font-semibold text-blue-900 mb-3">Available Offline:</p>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>✓ View your cached bookings</li>
            <li>✓ Access flight details</li>
            <li>✓ View booking confirmations</li>
          </ul>
        </div>

        <div className="bg-yellow-50 rounded-lg p-4 mb-6 text-left">
          <p className="text-sm font-semibold text-yellow-900 mb-3">Not Available Offline:</p>
          <ul className="space-y-2 text-sm text-yellow-800">
            <li>✗ Search new flights</li>
            <li>✗ Make new bookings</li>
            <li>✗ Reschedule flights</li>
            <li>✗ Cancel bookings</li>
          </ul>
        </div>

        <p className="text-gray-600 text-sm mb-8">
          Please check your internet connection and try again.
        </p>

        <Link
          href="/bookings"
          className="btn-primary inline-flex items-center gap-2 mb-4"
        >
          <Home size={18} />
          View My Bookings
        </Link>

        <button
          onClick={() => window.location.reload()}
          className="btn-secondary w-full"
        >
          Reload Page
        </button>
      </div>
    </div>
  );
}
