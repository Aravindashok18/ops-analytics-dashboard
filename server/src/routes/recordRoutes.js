import { Router } from "express";
import { listRecords, getRecord, createRecord, updateRecord, deleteRecord } from "../controllers/recordController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", listRecords);
router.get("/:id", getRecord);
router.post("/", requireRole("admin"), createRecord);
router.put("/:id", requireRole("admin"), updateRecord);
router.delete("/:id", requireRole("admin"), deleteRecord);

export default router;
