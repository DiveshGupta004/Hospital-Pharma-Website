import { Router } from "express";
import { requireStaff } from "../middleware/auth.js";
import {
  purchases,
  addBatch,
  listBatches,
  adjustStock,
} from "../controllers/inventory.js";

const router = Router();
import { permission } from "../middleware/auth.js";
router.use(requireStaff);
router.get("/purchases", purchases);
router.post("/purchases", permission("canStock"), addBatch);
router.get("/batches", listBatches);
router.post("/batches", permission("canStock"), addBatch);
router.patch("/batches/:id/stock", permission("canStock"), adjustStock);

export default router;
