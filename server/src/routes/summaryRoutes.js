import { Router } from "express";
import { dailySummary, byProductSummary, byRegionSummary } from "../controllers/summaryController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/daily", dailySummary);
router.get("/by-product", byProductSummary);
router.get("/by-region", byRegionSummary);

export default router;
