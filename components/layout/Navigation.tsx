"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useUserStore } from "@/store/userStore";
import { useFlightStore } from "@/store/flightStore";
import { createClient } from "@/lib/supabase/client";
import { clearCachedBookings } from "@/lib/bookings/offlineCache";
import { Menu, X, LogOut, User } from "lucide-react";
import { useState } from "react";

export default function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, resetStore } = useUserStore();
  const resetFlightStore = useFlightStore((state) => state.resetStore);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const supabase = createClient();

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      clearCachedBookings(user?.id);
      resetStore();
      resetFlightStore();
      setIsMenuOpen(false);
      router.push("/");
    } catch (error) { 
      console.error("Logout error:", error);
    }
  };

  const isActive = (path: string) => pathname === path;

  return ( 
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded bg-blue-600 flex items-center justify-center text-white font-bold">
              ✈
            </div>
            <span className="font-bold text-lg hidden sm:inline">Flight Booking</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            <Link
              href="/"
              className={`transition-colors ${
                isActive("/") ? "text-blue-600 font-medium" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Search
            </Link>
            {isAuthenticated && (
              <Link
                href="/bookings"
                className={`transition-colors ${
                  isActive("/bookings")
                    ? "text-blue-600 font-medium"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                My Bookings
              </Link>
            )}
          </div>

          {/* Auth Section */}
          <div className="hidden md:flex items-center gap-4">
            {isAuthenticated && user ? (
              <>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User size={16} />
                  <span className="truncate">{user.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="btn-secondary flex items-center gap-2"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <Link href="/auth/login" className="btn-primary">
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden pb-4 border-t border-gray-200">
            <Link
              href="/"
              className={`block py-2 transition-colors ${
                isActive("/") ? "text-blue-600 font-medium" : "text-gray-600"
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              Search
            </Link>
            {isAuthenticated && (
              <Link
                href="/bookings"
                className={`block py-2 transition-colors ${
                  isActive("/bookings") ? "text-blue-600 font-medium" : "text-gray-600"
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                My Bookings
              </Link>
            )}
            <div className="mt-4 pt-4 border-t border-gray-200">
              {isAuthenticated ? (
                <>
                  <div className="text-sm text-gray-600 mb-3">{user?.email}</div>
                  <button
                    onClick={handleLogout}
                    className="btn-secondary w-full flex items-center justify-center gap-2"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </>
              ) : (
                <Link href="/auth/login" className="btn-primary w-full block text-center">
                  Login
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
