import { getDbPool } from "../config/db.js";
import { mapUserRow } from "../models/domnerModels.js";

export async function getOrCreateTraveler(uid, email, displayName = "DOMNER Traveler") {
  try {
    const result = await getDbPool().query(
      `INSERT INTO users (uid, email, display_name)
       VALUES ($1, $2, $3)
       ON CONFLICT (uid) DO UPDATE SET email = EXCLUDED.email, updated_at = NOW()
       RETURNING *`,
      [uid, email || `${uid}@users.local`, displayName]
    );
    return mapUserRow(result.rows[0]);
  } catch (error) {
    console.error("Traveler upsert failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}

export async function listFavoritesByUid(uid) {
  try {
    const result = await getDbPool().query(
      `SELECT f.item_id
       FROM favorites f
       INNER JOIN users u ON u.id = f.user_id
       WHERE u.uid = $1
       ORDER BY f.created_at DESC`,
      [uid]
    );
    return result.rows.map((row) => row.item_id);
  } catch (error) {
    console.error("Favorites query failed:", error);
    throw new Error("Database query failed. Please try again later.", { cause: error });
  }
}
