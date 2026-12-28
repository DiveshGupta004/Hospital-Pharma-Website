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

import Batch from "../models/Batch.js";
import { objectId, text } from "../validation.js";
import { fail } from "../models/Operations.js";
import { z } from "zod";
router.post("/batches/:id/return", permission("canStock"), async (req, res) => {
  const { quantity, reason, reference } = z
    .strictObject({
      quantity: z.int().positive().max(1000000),
      reason: text(150),
      reference: text(60),
    })
    .parse(req.body);
  const actor = req.staff.id;
  const updated = await Batch.findOneAndUpdate(
    {
      _id: objectId.parse(req.params.id),
      supplier: { $ne: null },
      quantity: { $gte: quantity },
      "movements.reference": { $ne: reference },
    },
    {
      $inc: { quantity: -quantity },
      $set: { updatedBy: actor },
      $push: {
        movements: {
          at: new Date(),
          kind: "supplier return",
          change: -quantity,
          actor,
          reason,
          reference,
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated)
    fail(409, "Check supplier, remaining units and return reference.");
  res.json(updated);
});
export default router;
