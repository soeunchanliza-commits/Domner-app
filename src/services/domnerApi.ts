import { authFetch } from "../lib/firebase";
import type { Booking, ItineraryStop } from "../types/domner";

export async function syncUserProfile(): Promise<{
  uid: string;
  email: string;
  displayName: string;
  homeCity: string;
  travelPace: string;
}> {
  const res = await authFetch("/api/me");
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Unable to load account profile.");
  }
  const data = await res.json();
  return data.user;
}

export async function fetchSavedFavorites(): Promise<string[]> {
  const res = await authFetch("/api/favorites");
  if (!res.ok) throw new Error("Unable to load saved places.");
  const data = await res.json();
  return Array.isArray(data.favorites) ? data.favorites : [];
}

export async function updateSavedFavorite(
  itemId: string,
  saved: boolean
): Promise<string[]> {
  const res = await authFetch("/api/favorites", {
    method: "PUT",
    body: JSON.stringify({ itemId, saved }),
  });
  if (!res.ok) throw new Error("Unable to update saved place.");
  const data = await res.json();
  return Array.isArray(data.favorites) ? data.favorites : [];
}

export async function fetchItineraryStops(): Promise<ItineraryStop[]> {
  const res = await authFetch("/api/itinerary");
  if (!res.ok) throw new Error("Unable to load itinerary stops.");
  const data = await res.json();
  return Array.isArray(data.stops) ? data.stops : [];
}

export async function createItineraryStop(
  stop: ItineraryStop
): Promise<ItineraryStop[]> {
  const res = await authFetch("/api/itinerary", {
    method: "POST",
    body: JSON.stringify(stop),
  });
  if (!res.ok) throw new Error("Unable to save itinerary stop.");
  const data = await res.json();
  return Array.isArray(data.stops) ? data.stops : [];
}

export async function removeItineraryStop(
  stopId: string
): Promise<ItineraryStop[]> {
  const res = await authFetch(`/api/itinerary/${encodeURIComponent(stopId)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Unable to remove itinerary stop.");
  const data = await res.json();
  return Array.isArray(data.stops) ? data.stops : [];
}

export async function fetchUserBookings(): Promise<Booking[]> {
  const res = await authFetch("/api/bookings");
  if (!res.ok) throw new Error("Unable to load bookings.");
  const data = await res.json();
  return Array.isArray(data.bookings) ? data.bookings : [];
}

export async function createUserBooking(booking: Booking): Promise<Booking[]> {
  const res = await authFetch("/api/bookings", {
    method: "POST",
    body: JSON.stringify(booking),
  });
  if (!res.ok) throw new Error("Unable to save booking.");
  const data = await res.json();
  return Array.isArray(data.bookings) ? data.bookings : [];
}

export async function cancelUserBooking(reference: string): Promise<Booking[]> {
  const res = await authFetch(
    `/api/bookings/${encodeURIComponent(reference)}/cancel`,
    { method: "PATCH" }
  );
  if (!res.ok) throw new Error("Unable to cancel booking.");
  const data = await res.json();
  return Array.isArray(data.bookings) ? data.bookings : [];
}
