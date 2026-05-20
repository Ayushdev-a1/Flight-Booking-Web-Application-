import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Flight, Seat, SearchQuery, Booking } from "@/types";

interface FlightStoreState {
  // Search state
  searchQuery: SearchQuery | null;
  setSearchQuery: (query: SearchQuery) => void;
  clearSearchQuery: () => void;

  // Flight selection
  selectedFlight: Flight | null;
  setSelectedFlight: (flight: Flight | null) => void;

  // Seat selection
  selectedSeat: Seat | null;
  setSelectedSeat: (seat: Seat | null) => void;
  selectedSeats: Map<string, Seat>;
  addSelectedSeat: (seatId: string, seat: Seat) => void;
  removeSelectedSeat: (seatId: string) => void;
  clearSelectedSeats: () => void;

  // Booking step
  currentBookingStep:
    | "search"
    | "results"
    | "seatSelection"
    | "passengerDetails"
    | "confirmation";
  setCurrentBookingStep: (
    step: 
      | "search"
      | "results"
      | "seatSelection"
      | "passengerDetails"
      | "confirmation"
  ) => void;

  // Passenger form data
  passengerFormData: Record<string, unknown>;
  setPassengerFormData: (data: Record<string, unknown>) => void;

  // Optimistic updates
  optimisticSeats: Set<string>;
  markSeatOptimistic: (seatId: string) => void;
  removeOptimisticSeat: (seatId: string) => void;

  // Reset
  resetStore: () => void;
}

const initialSearchQuery: SearchQuery = {
  origin: "",
  destination: "",
  departureDate: "",
  passengerCount: 1,
  class: "economy",
};

export const useFlightStore = create<FlightStoreState>()(
  persist(
    (set) => ({
      searchQuery: null,
      setSearchQuery: (query) => set({ searchQuery: query }),
      clearSearchQuery: () => set({ searchQuery: null }),

      selectedFlight: null,
      setSelectedFlight: (flight) => set({ selectedFlight: flight }),

      selectedSeat: null,
      setSelectedSeat: (seat) => set({ selectedSeat: seat }),

      selectedSeats: new Map(),
      addSelectedSeat: (seatId, seat) =>
        set((state) => {
          const newSeats = new Map(state.selectedSeats);
          newSeats.set(seatId, seat);
          return { selectedSeats: newSeats };
        }),
      removeSelectedSeat: (seatId) =>
        set((state) => {
          const newSeats = new Map(state.selectedSeats);
          newSeats.delete(seatId);
          return { selectedSeats: newSeats };
        }),
      clearSelectedSeats: () => set({ selectedSeats: new Map() }),

      currentBookingStep: "search",
      setCurrentBookingStep: (step) => set({ currentBookingStep: step }),

      passengerFormData: {},
      setPassengerFormData: (data) => set({ passengerFormData: data }),

      optimisticSeats: new Set(),
      markSeatOptimistic: (seatId) =>
        set((state) => {
          const newSet = new Set(state.optimisticSeats);
          newSet.add(seatId);
          return { optimisticSeats: newSet };
        }),
      removeOptimisticSeat: (seatId) =>
        set((state) => {
          const newSet = new Set(state.optimisticSeats);
          newSet.delete(seatId);
          return { optimisticSeats: newSet };
        }),

      resetStore: () =>
        set({
          searchQuery: null,
          selectedFlight: null,
          selectedSeat: null,
          selectedSeats: new Map(),
          currentBookingStep: "search",
          passengerFormData: {},
          optimisticSeats: new Set(),
        }),
    }),
    {
      name: "flight-store",
      partialize: (state) => ({
        searchQuery: state.searchQuery,
        currentBookingStep: state.currentBookingStep,
        passengerFormData: {
          ...state.passengerFormData,
          // Exclude sensitive fields like passport numbers
          passport_no: undefined,
        },
      }),
    }
  )
);
