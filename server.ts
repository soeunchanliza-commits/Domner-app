import dotenv from "dotenv";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";
import { requireAuth, type AuthRequest } from "./src/middleware/auth.ts";
import {
  cancelBookingForUser,
  createBookingForUser,
  createStopForUser,
  deleteStopForUser,
  getBookingsForUid,
  getFavoritesForUid,
  getOrCreateUser,
  getStopsForUid,
  setFavoriteForUser,
} from "./src/db/domner.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "256kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "domner" });
});

app.get("/api/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? "";
    const name =
      typeof req.user!.name === "string" ? req.user!.name : "DOMNER Traveler";
    const user = await getOrCreateUser(uid, email, name);
    res.json({
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        homeCity: user.homeCity,
        travelPace: user.travelPace,
      },
    });
  } catch (error) {
    console.error("Failed to fetch user profile:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load profile.";
    res.status(500).json({ error: message });
  }
});

app.get("/api/favorites", requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await getOrCreateUser(uid, req.user!.email ?? "", req.user!.name);
    const favorites = await getFavoritesForUid(uid);
    res.json({ favorites });
  } catch (error) {
    console.error("Failed to fetch favorites:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load favorites.";
    res.status(500).json({ error: message });
  }
});

app.put("/api/favorites", requireAuth, async (req: AuthRequest, res) => {
  const itemId =
    typeof req.body?.itemId === "string" ? req.body.itemId.trim() : "";
  const saved = Boolean(req.body?.saved);

  if (!itemId || itemId.length > 100) {
    res.status(400).json({ error: "Invalid destination or experience id." });
    return;
  }

  try {
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? "",
      req.user!.name
    );
    await setFavoriteForUser(user.id, itemId, saved);
    const favorites = await getFavoritesForUid(req.user!.uid);
    res.json({ favorites });
  } catch (error) {
    console.error("Failed to update favorite:", error);
    const message =
      error instanceof Error ? error.message : "Failed to save favorite.";
    res.status(500).json({ error: message });
  }
});

app.get("/api/itinerary", requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await getOrCreateUser(uid, req.user!.email ?? "", req.user!.name);
    const stops = await getStopsForUid(uid);
    res.json({ stops });
  } catch (error) {
    console.error("Failed to fetch itinerary:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load itinerary.";
    res.status(500).json({ error: message });
  }
});

app.post("/api/itinerary", requireAuth, async (req: AuthRequest, res) => {
  const clientStopId =
    typeof req.body?.id === "string" && req.body.id.trim()
      ? req.body.id.trim().slice(0, 120)
      : `stop-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const day = Number(req.body?.day);
  const destinationId =
    typeof req.body?.destinationId === "string"
      ? req.body.destinationId.trim()
      : "";
  const title =
    typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const timeOfDay =
    req.body?.timeOfDay === "Afternoon" || req.body?.timeOfDay === "Evening"
      ? req.body.timeOfDay
      : "Morning";
  const durationHours = Number(req.body?.durationHours ?? 2);
  const estimatedCostUsd = Number(req.body?.estimatedCostUsd ?? 0);
  const notes =
    typeof req.body?.notes === "string" ? req.body.notes.trim().slice(0, 500) : "";

  if (
    !Number.isInteger(day) ||
    day < 1 ||
    day > 30 ||
    !destinationId ||
    destinationId.length > 80 ||
    !title ||
    title.length > 200 ||
    !Number.isFinite(durationHours) ||
    durationHours < 0 ||
    durationHours > 24 ||
    !Number.isFinite(estimatedCostUsd) ||
    estimatedCostUsd < 0 ||
    estimatedCostUsd > 100000
  ) {
    res.status(400).json({ error: "Invalid itinerary stop payload." });
    return;
  }

  try {
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? "",
      req.user!.name
    );
    await createStopForUser(user.id, {
      clientStopId,
      day,
      destinationId,
      title,
      timeOfDay,
      durationHours,
      estimatedCostUsd,
      notes,
    });
    const stops = await getStopsForUid(req.user!.uid);
    res.status(201).json({ stops });
  } catch (error) {
    console.error("Failed to create itinerary stop:", error);
    const message =
      error instanceof Error ? error.message : "Failed to save itinerary stop.";
    res.status(500).json({ error: message });
  }
});

app.delete(
  "/api/itinerary/:stopId",
  requireAuth,
  async (req: AuthRequest, res) => {
    const stopId = String(req.params.stopId ?? "").trim();
    if (!stopId || stopId.length > 120) {
      res.status(400).json({ error: "Invalid itinerary stop id." });
      return;
    }

    try {
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email ?? "",
        req.user!.name
      );
      await deleteStopForUser(user.id, stopId);
      const stops = await getStopsForUid(req.user!.uid);
      res.json({ stops });
    } catch (error) {
      console.error("Failed to delete itinerary stop:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to remove itinerary stop.";
      res.status(500).json({ error: message });
    }
  }
);

app.get("/api/bookings", requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await getOrCreateUser(uid, req.user!.email ?? "", req.user!.name);
    const bookings = await getBookingsForUid(uid);
    res.json({ bookings });
  } catch (error) {
    console.error("Failed to fetch bookings:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load bookings.";
    res.status(500).json({ error: message });
  }
});

app.post("/api/bookings", requireAuth, async (req: AuthRequest, res) => {
  const reference =
    typeof req.body?.reference === "string" ? req.body.reference.trim() : "";
  const experienceId =
    typeof req.body?.experienceId === "string"
      ? req.body.experienceId.trim()
      : "";
  const experienceTitle =
    typeof req.body?.experienceTitle === "string"
      ? req.body.experienceTitle.trim()
      : "";
  const destinationName =
    typeof req.body?.destinationName === "string"
      ? req.body.destinationName.trim()
      : "";
  const travelDate =
    typeof req.body?.date === "string" ? req.body.date.trim() : "";
  const guests = Number(req.body?.guests);
  const totalUsd = Number(req.body?.totalUsd);
  const travelerName =
    typeof req.body?.travelerName === "string"
      ? req.body.travelerName.trim()
      : "";
  const travelerEmail =
    typeof req.body?.travelerEmail === "string"
      ? req.body.travelerEmail.trim()
      : "";

  if (
    !reference ||
    reference.length > 64 ||
    !experienceId ||
    !experienceTitle ||
    !destinationName ||
    !/^\d{4}-\d{2}-\d{2}$/.test(travelDate) ||
    !Number.isInteger(guests) ||
    guests < 1 ||
    guests > 50 ||
    !Number.isFinite(totalUsd) ||
    totalUsd < 0 ||
    totalUsd > 100000 ||
    !travelerName ||
    !travelerEmail
  ) {
    res.status(400).json({ error: "Invalid booking details." });
    return;
  }

  try {
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? "",
      req.user!.name
    );
    await createBookingForUser(user.id, {
      reference,
      experienceId: experienceId.slice(0, 100),
      experienceTitle: experienceTitle.slice(0, 200),
      destinationName: destinationName.slice(0, 120),
      travelDate,
      guests,
      totalUsd,
      travelerName: travelerName.slice(0, 160),
      travelerEmail: travelerEmail.slice(0, 200),
      travelerPhone:
        typeof req.body?.travelerPhone === "string"
          ? req.body.travelerPhone.trim().slice(0, 60)
          : null,
      specialNotes:
        typeof req.body?.specialNotes === "string"
          ? req.body.specialNotes.trim().slice(0, 500)
          : null,
      paymentMethod:
        req.body?.paymentMethod === "qr" || req.body?.paymentMethod === "visa"
          ? req.body.paymentMethod
          : null,
      paymentSummary:
        typeof req.body?.paymentSummary === "string"
          ? req.body.paymentSummary.trim().slice(0, 200)
          : null,
      paidAt:
        typeof req.body?.paidAt === "string"
          ? req.body.paidAt.trim().slice(0, 64)
          : null,
    });
    const bookings = await getBookingsForUid(req.user!.uid);
    res.status(201).json({ bookings });
  } catch (error) {
    console.error("Failed to create booking:", error);
    const message =
      error instanceof Error ? error.message : "Failed to save booking.";
    res.status(500).json({ error: message });
  }
});

app.patch(
  "/api/bookings/:reference/cancel",
  requireAuth,
  async (req: AuthRequest, res) => {
    const reference = String(req.params.reference ?? "").trim();
    if (!reference || reference.length > 64) {
      res.status(400).json({ error: "Invalid booking reference." });
      return;
    }

    try {
      const user = await getOrCreateUser(
        req.user!.uid,
        req.user!.email ?? "",
        req.user!.name
      );
      await cancelBookingForUser(user.id, reference);
      const bookings = await getBookingsForUid(req.user!.uid);
      res.json({ bookings });
    } catch (error) {
      console.error("Failed to cancel booking:", error);
      const message =
        error instanceof Error ? error.message : "Failed to cancel booking.";
      res.status(500).json({ error: message });
    }
  }
);

app.post("/api/assistant", async (req, res) => {
  const query = typeof req.body?.query === "string" ? req.body.query.trim() : "";
  const language = req.body?.language === "KM" ? "KM" : "EN";

  if (!query || query.length > 500) {
    res.status(400).json({
      error: "Please enter a travel question or trip idea (up to 500 characters).",
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    res.status(503).json({
      error:
        "Live AI suggestions require a configured Gemini API key in Settings > Secrets. You can still browse our curated Cambodia routes below.",
    });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Traveler request: "${query}". Preferred UI language: ${language === "KM" ? "English with warm Khmer place names" : "English with Khmer place names"}.`,
      config: {
        systemInstruction:
          "You are DOMNER (ដំណើរ), a warm, knowledgeable Cambodian travel editorial curator. Recommend 3 thoughtful, realistic Cambodian travel ideas anchored across Siem Reap, Kampot, Koh Rong, or Phnom Penh. Keep descriptions grounded, warm, and concise.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "A warm 1-2 sentence editorial overview answering the traveler's request.",
            },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  destinationId: {
                    type: Type.STRING,
                    description: "Must be one of: siem-reap, kampot, koh-rong, phnom-penh",
                  },
                  dayNote: {
                    type: Type.STRING,
                    description: "Short practical timing note, e.g. 'Early morning · 3.5 hrs'",
                  },
                  estimatedUsd: { type: Type.NUMBER },
                  reason: { type: Type.STRING },
                },
                required: ["title", "destinationId", "dayNote", "estimatedUsd", "reason"],
              },
            },
          },
          required: ["summary", "suggestions"],
        },
      },
    });

    const rawText = (response.text ?? "").trim();
    if (!rawText) {
      res.status(502).json({ error: "Received an empty response from the travel assistant." });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to reach travel assistant.";
    res.status(502).json({
      error: `Travel assistant could not complete your request right now. (${message})`,
    });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const hmrDisabled = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: hmrDisabled ? false : true,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`DOMNER server listening on http://localhost:${PORT}`);
  });
}

startServer();
