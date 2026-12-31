-- Sample idempotent seed script for local development databases.
-- Demonstrates inserting a demo traveler profile and starter itinerary stops.

INSERT INTO "users" ("uid", "email", "display_name", "home_city", "travel_pace")
VALUES ('demo-traveler-uid', 'demo@domner-travel.example', 'Sovannary Sok', 'Phnom Penh', 'Balanced')
ON CONFLICT ("uid") DO NOTHING;

INSERT INTO "favorites" ("user_id", "item_id")
SELECT id, 'siem-reap' FROM "users" WHERE "uid" = 'demo-traveler-uid'
ON CONFLICT ("user_id", "item_id") DO NOTHING;

INSERT INTO "itinerary_stops" (
  "client_stop_id",
  "user_id",
  "day",
  "destination_id",
  "title",
  "time_of_day",
  "duration_hours",
  "estimated_cost_usd",
  "notes"
)
SELECT
  'seed-stop-angkor',
  id,
  1,
  'siem-reap',
  'Angkor Wat Dawn Reflection Walk',
  'Morning',
  3.5,
  32,
  'Arrive before sunrise near the west lotus pond.'
FROM "users" WHERE "uid" = 'demo-traveler-uid'
ON CONFLICT ("client_stop_id") DO NOTHING;
