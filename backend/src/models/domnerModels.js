export const TABLES = {
  users: "users",
  favorites: "favorites",
  itineraryStops: "itinerary_stops",
  bookings: "bookings",
};

export function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    uid: row.uid,
    email: row.email,
    displayName: row.display_name,
    homeCity: row.home_city,
    travelPace: row.travel_pace,
  };
}
