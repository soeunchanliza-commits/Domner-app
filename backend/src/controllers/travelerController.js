import { getOrCreateTraveler, listFavoritesByUid } from "../services/travelerService.js";

export function healthCheck(_req, res) {
  res.json({ ok: true, service: "domner-backend" });
}

export async function getCurrentTraveler(req, res) {
  try {
    const user = await getOrCreateTraveler(
      req.user.uid,
      req.user.email ?? "",
      typeof req.user.name === "string" ? req.user.name : "DOMNER Traveler"
    );
    res.json({ user });
  } catch (error) {
    console.error("getCurrentTraveler error:", error);
    res.status(500).json({ error: error.message || "Failed to load profile." });
  }
}

export async function getFavorites(req, res) {
  try {
    const favorites = await listFavoritesByUid(req.user.uid);
    res.json({ favorites });
  } catch (error) {
    console.error("getFavorites error:", error);
    res.status(500).json({ error: error.message || "Failed to load favorites." });
  }
}
