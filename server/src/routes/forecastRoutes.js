import { Router } from "express";
import { getForecast } from "../controllers/forecastController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.get("/:productId", requireAuth, getForecast);

export default router;
