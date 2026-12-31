const API_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) ||
  "";

export async function apiRequest(path, options = {}, idToken) {
  const headers = new Headers(options.headers || {});
  if (idToken) {
    headers.set("Authorization", `Bearer ${idToken}`);
  }
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${response.status})`);
  }
  return response.json();
}

export const checkHealth = () => apiRequest("/api/health");
export const fetchFavorites = (token) => apiRequest("/api/favorites", {}, token);
export const fetchItinerary = (token) => apiRequest("/api/itinerary", {}, token);
export const fetchBookings = (token) => apiRequest("/api/bookings", {}, token);
