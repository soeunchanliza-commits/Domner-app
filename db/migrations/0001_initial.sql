-- Initial DOMNER migration matching Drizzle schema in src/db/schema.ts
-- Managed schema pushes in AI Studio run via `src/db/drizzle.config.ts` (out: ./db/migrations).

BEGIN;

CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL,
  "uid" text NOT NULL UNIQUE,
  "email" text NOT NULL,
  "display_name" text DEFAULT 'DOMNER Traveler' NOT NULL,
  "phone" text,
  "home_city" text DEFAULT 'Phnom Penh' NOT NULL,
  "travel_pace" text DEFAULT 'Balanced' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "favorites" (
  "id" serial PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL REFERENCES "public"."users"("id") ON DELETE cascade,
  "item_id" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "favorites_user_item_idx"
  ON "favorites" USING btree ("user_id", "item_id");

CREATE TABLE IF NOT EXISTS "itinerary_stops" (
  "id" serial PRIMARY KEY NOT NULL,
  "client_stop_id" text NOT NULL UNIQUE,
  "user_id" integer NOT NULL REFERENCES "public"."users"("id") ON DELETE cascade,
  "day" integer NOT NULL,
  "destination_id" text NOT NULL,
  "title" text NOT NULL,
  "time_of_day" text NOT NULL,
  "duration_hours" double precision DEFAULT 2 NOT NULL,
  "estimated_cost_usd" double precision DEFAULT 0 NOT NULL,
  "notes" text DEFAULT '' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "bookings" (
  "id" serial PRIMARY KEY NOT NULL,
  "reference" text NOT NULL UNIQUE,
  "user_id" integer NOT NULL REFERENCES "public"."users"("id") ON DELETE cascade,
  "experience_id" text NOT NULL,
  "experience_title" text NOT NULL,
  "destination_name" text NOT NULL,
  "travel_date" text NOT NULL,
  "guests" integer NOT NULL,
  "total_usd" double precision NOT NULL,
  "traveler_name" text NOT NULL,
  "traveler_email" text NOT NULL,
  "traveler_phone" text,
  "special_notes" text,
  "status" text DEFAULT 'Confirmed' NOT NULL,
  "payment_method" text,
  "payment_status" text DEFAULT 'Paid',
  "payment_summary" text,
  "paid_at" text,
  "created_at" timestamp DEFAULT now() NOT NULL
);

COMMIT;
