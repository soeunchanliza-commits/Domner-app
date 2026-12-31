import { Router } from "express";
import {
  getCurrentTraveler,
  getFavorites,
  healthCheck,
} from "../controllers/travelerController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/health", healthCheck);
router.get("/me", requireAuth, getCurrentTraveler);
router.get("/favorites", requireAuth, getFavorites);

export default router;
