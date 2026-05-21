import type { BookingDetails } from "@/types";

const BOOKING_CACHE_PREFIX = "flight-booking-offline-bookings";

const getBookingCacheKey = (userId: string) => `${BOOKING_CACHE_PREFIX}:${userId}`;

export function readCachedBookings(userId: string) {
  if (typeof window === "undefined") {
    return [];
  }

  const cachedValue = window.localStorage.getItem(getBookingCacheKey(userId));

  if (!cachedValue) {
    return [];
  }

  try {
    return JSON.parse(cachedValue) as BookingDetails[];
  } catch {
    window.localStorage.removeItem(getBookingCacheKey(userId));
    return [];
  }
}

export function writeCachedBookings(userId: string, bookings: BookingDetails[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(getBookingCacheKey(userId), JSON.stringify(bookings));
}

export function clearCachedBookings(userId?: string) {
  if (typeof window === "undefined" || !userId) {
    return;
  }

  window.localStorage.removeItem(getBookingCacheKey(userId));
}
