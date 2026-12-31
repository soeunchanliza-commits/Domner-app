import { and, desc, eq } from "drizzle-orm";
import { db } from "./index.ts";
import { bookings, favorites, itineraryStops, users } from "./schema.ts";

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string
) {
  try {
    const cleanEmail = email.trim() || `${uid}@users.local`;
    const cleanName = displayName?.trim() || "DOMNER Traveler";
    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        displayName: cleanName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error("Database user upsert failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function getUserProfileByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Database profile lookup failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function getFavoritesForUid(uid: string): Promise<string[]> {
  try {
    const rows = await db
      .select({ itemId: favorites.itemId })
      .from(favorites)
      .innerJoin(users, eq(favorites.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(favorites.createdAt));
    return rows.map((row) => row.itemId);
  } catch (error) {
    console.error("Database favorites query failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function setFavoriteForUser(
  userId: number,
  itemId: string,
  saved: boolean
) {
  try {
    if (saved) {
      await db
        .insert(favorites)
        .values({ userId, itemId })
        .onConflictDoNothing({
          target: [favorites.userId, favorites.itemId],
        });
    } else {
      await db
        .delete(favorites)
        .where(and(eq(favorites.userId, userId), eq(favorites.itemId, itemId)));
    }
  } catch (error) {
    console.error("Database favorite update failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function getStopsForUid(uid: string) {
  try {
    return await db
      .select({
        id: itineraryStops.clientStopId,
        day: itineraryStops.day,
        destinationId: itineraryStops.destinationId,
        title: itineraryStops.title,
        timeOfDay: itineraryStops.timeOfDay,
        durationHours: itineraryStops.durationHours,
        estimatedCostUsd: itineraryStops.estimatedCostUsd,
        notes: itineraryStops.notes,
        createdAt: itineraryStops.createdAt,
      })
      .from(itineraryStops)
      .innerJoin(users, eq(itineraryStops.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(itineraryStops.day, itineraryStops.id);
  } catch (error) {
    console.error("Database itinerary query failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function createStopForUser(
  userId: number,
  input: {
    clientStopId: string;
    day: number;
    destinationId: string;
    title: string;
    timeOfDay: string;
    durationHours: number;
    estimatedCostUsd: number;
    notes: string;
  }
) {
  try {
    const [inserted] = await db
      .insert(itineraryStops)
      .values({
        userId,
        ...input,
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error("Database itinerary insert failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function deleteStopForUser(userId: number, clientStopId: string) {
  try {
    const deleted = await db
      .delete(itineraryStops)
      .where(
        and(
          eq(itineraryStops.userId, userId),
          eq(itineraryStops.clientStopId, clientStopId)
        )
      )
      .returning({ id: itineraryStops.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Database itinerary delete failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function getBookingsForUid(uid: string) {
  try {
    return await db
      .select({
        id: bookings.reference,
        reference: bookings.reference,
        experienceId: bookings.experienceId,
        experienceTitle: bookings.experienceTitle,
        destinationName: bookings.destinationName,
        date: bookings.travelDate,
        guests: bookings.guests,
        totalUsd: bookings.totalUsd,
        travelerName: bookings.travelerName,
        travelerEmail: bookings.travelerEmail,
        travelerPhone: bookings.travelerPhone,
        specialNotes: bookings.specialNotes,
        status: bookings.status,
        paymentMethod: bookings.paymentMethod,
        paymentStatus: bookings.paymentStatus,
        paymentSummary: bookings.paymentSummary,
        paidAt: bookings.paidAt,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(bookings.createdAt));
  } catch (error) {
    console.error("Database bookings query failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function createBookingForUser(
  userId: number,
  input: {
    reference: string;
    experienceId: string;
    experienceTitle: string;
    destinationName: string;
    travelDate: string;
    guests: number;
    totalUsd: number;
    travelerName: string;
    travelerEmail: string;
    travelerPhone?: string | null;
    specialNotes?: string | null;
    paymentMethod?: string | null;
    paymentSummary?: string | null;
    paidAt?: string | null;
  }
) {
  try {
    const [inserted] = await db
      .insert(bookings)
      .values({
        userId,
        ...input,
        status: "Confirmed",
        paymentStatus: "Paid",
      })
      .returning();
    return inserted;
  } catch (error) {
    console.error("Database booking insert failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}

export async function cancelBookingForUser(userId: number, reference: string) {
  try {
    const updated = await db
      .update(bookings)
      .set({ status: "Cancelled" })
      .where(and(eq(bookings.userId, userId), eq(bookings.reference, reference)))
      .returning({ id: bookings.id });
    return updated.length > 0;
  } catch (error) {
    console.error("Database booking cancel failed:", error);
    throw new Error("Database query failed. Please try again later.", {
      cause: error,
    });
  }
}
