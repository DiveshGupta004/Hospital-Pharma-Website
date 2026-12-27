import { Router } from "express";
import { requireStaff } from "../middleware/auth.js";
import {
  purchases,
  addBatch,
  listBatches,
  adjustStock,
} from "../controllers/inventory.js";

const router = Router();
router.use(requireStaff);
router.get("/purchases", purchases);
router.post("/purchases", addBatch);
router.get("/batches", listBatches);
router.post("/batches", addBatch);
router.patch("/batches/:id/stock", adjustStock);

export default router;
