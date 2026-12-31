import { relations } from "drizzle-orm";
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  email: text("email").notNull(),
  displayName: text("display_name").notNull().default("DOMNER Traveler"),
  phone: text("phone"),
  homeCity: text("home_city").notNull().default("Phnom Penh"),
  travelPace: text("travel_pace").notNull().default("Balanced"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const favorites = pgTable(
  "favorites",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    itemId: text("item_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("favorites_user_item_idx").on(table.userId, table.itemId),
  ]
);

export const itineraryStops = pgTable("itinerary_stops", {
  id: serial("id").primaryKey(),
  clientStopId: text("client_stop_id").notNull().unique(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  day: integer("day").notNull(),
  destinationId: text("destination_id").notNull(),
  title: text("title").notNull(),
  timeOfDay: text("time_of_day").notNull(),
  durationHours: doublePrecision("duration_hours").notNull().default(2),
  estimatedCostUsd: doublePrecision("estimated_cost_usd").notNull().default(0),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull().unique(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  experienceId: text("experience_id").notNull(),
  experienceTitle: text("experience_title").notNull(),
  destinationName: text("destination_name").notNull(),
  travelDate: text("travel_date").notNull(),
  guests: integer("guests").notNull(),
  totalUsd: doublePrecision("total_usd").notNull(),
  travelerName: text("traveler_name").notNull(),
  travelerEmail: text("traveler_email").notNull(),
  travelerPhone: text("traveler_phone"),
  specialNotes: text("special_notes"),
  status: text("status").notNull().default("Confirmed"),
  paymentMethod: text("payment_method"),
  paymentStatus: text("payment_status").default("Paid"),
  paymentSummary: text("payment_summary"),
  paidAt: text("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  favorites: many(favorites),
  itineraryStops: many(itineraryStops),
  bookings: many(bookings),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, {
    fields: [favorites.userId],
    references: [users.id],
  }),
}));

export const itineraryStopsRelations = relations(itineraryStops, ({ one }) => ({
  user: one(users, {
    fields: [itineraryStops.userId],
    references: [users.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
}));
