import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser, BookingDetails } from "@/types";

interface UserStoreState {
  // Auth session
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (value: boolean) => void;

  // Cached bookings
  cachedBookings: BookingDetails[];
  setCachedBookings: (bookings: BookingDetails[]) => void;
  addBooking: (booking: BookingDetails) => void;
  updateBooking: (bookingId: string, booking: BookingDetails) => void;
  deleteBooking: (bookingId: string) => void;

  // Session token
  sessionToken: string | null;
  setSessionToken: (token: string | null) => void;

  // Loading state
  isLoading: boolean;
  setIsLoading: (value: boolean) => void;

  // Reset
  resetStore: () => void;
}

export const useUserStore = create<UserStoreState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      isAuthenticated: false,
      setIsAuthenticated: (isAuthenticated) => set({ isAuthenticated }),

      cachedBookings: [],
      setCachedBookings: (bookings) => set({ cachedBookings: bookings }),
      addBooking: (booking) =>
        set((state) => ({
          cachedBookings: [...state.cachedBookings, booking],
        })),
      updateBooking: (bookingId, booking) =>
        set((state) => ({
          cachedBookings: state.cachedBookings.map((b) =>
            b.id === bookingId ? booking : b
          ),
        })),
      deleteBooking: (bookingId) =>
        set((state) => ({
          cachedBookings: state.cachedBookings.filter((b) => b.id !== bookingId),
        })),

      sessionToken: null,
      setSessionToken: (token) => set({ sessionToken: token }),

      isLoading: false,
      setIsLoading: (isLoading) => set({ isLoading }),

      resetStore: () =>
        set({
          user: null,
          isAuthenticated: false,
          cachedBookings: [],
          sessionToken: null,
          isLoading: false,
        }),
    }),
    {
      name: "user-store",
      partialize: (state) => ({
        sessionToken: state.sessionToken,
        cachedBookings: state.cachedBookings,
      }),
    }
  )
);
