import { z } from "zod";
import Batch, { MAX_QUANTITY } from "../models/Batch.js";
import { Supplier, money, found, list } from "../models/Operations.js";
import Medicine from "../models/Medicine.js";
import { objectId, pagination, text } from "../validation.js";

const dateOnly = (date = new Date()) => date.toISOString().slice(0, 10);
const batchDetails = z.strictObject({
  medicineId: objectId,
  supplierId: objectId.optional(),
  costMinor: money.optional(),
  reference: text(100).optional(),
  batchNumber: text(60).toUpperCase(),
  expiryDate: z.iso
    .date()
    .refine((date) => date >= dateOnly(), "Batch already expired."),
  quantity: z.int().min(1).max(MAX_QUANTITY),
});
const stockChange = z.strictObject({
  change: z
    .int()
    .min(-MAX_QUANTITY)
    .max(MAX_QUANTITY)
    .refine((n) => n !== 0, "Change cannot be zero."),
});
const filters = z.strictObject({
  ...pagination,
  medicineId: objectId.optional(),
  status: z.enum(["available", "expired", "out-of-stock"]).optional(),
});

function describe(batch) {
  const expired = batch.expiryDate < dateOnly();
  return {
    ...batch.toObject(),
    movements: undefined,
    status: batch.recalled
      ? "recalled"
      : expired
        ? "expired"
        : batch.quantity === 0
          ? "out-of-stock"
          : "available",
  };
}

export async function addBatch(req, res) {
  const { medicineId, supplierId, ...fields } = (
    req.path === "/purchases"
      ? batchDetails.required({
          supplierId: true,
          costMinor: true,
          reference: true,
        })
      : batchDetails
  ).parse(req.body);
  if (supplierId)
    found(await Supplier.exists({ _id: supplierId, archived: false }));
  if (!(await Medicine.exists({ _id: medicineId, archived: { $ne: true } }))) {
    return res.status(404).json({ error: "Medicine not found." });
  }
  const batch = await Batch.create({
    ...fields,
    received: fields.quantity,
    supplier: supplierId,
    movements: [
      {
        kind: supplierId ? "purchase" : "receipt",
        change: fields.quantity,
        actor: req.staff._id,
        at: new Date(),
      },
    ],
    medicine: medicineId,
    updatedBy: req.staff._id,
  });
  res.status(201).json(describe(batch));
}

export async function listBatches(req, res) {
  const { page, limit, medicineId, status } = filters.parse(req.query);
  const filter = medicineId ? { medicine: medicineId } : {};
  if (status === "expired") filter.expiryDate = { $lt: dateOnly() };
  if (status === "available" || status === "out-of-stock") {
    filter.expiryDate = { $gte: dateOnly() };
    filter.recalled = { $ne: true };
    filter.quantity = status === "available" ? { $gt: 0 } : 0;
  }

  const batches = await Batch.find(filter)
    .select("-movements")
    .sort({ expiryDate: 1, _id: 1 })
    .skip((page - 1) * limit)
    .limit(limit);
  res.json({ items: batches.map(describe), page, limit });
}

export async function adjustStock(req, res) {
  const id = objectId.parse(req.params.id);
  const { change } = stockChange.parse(req.body);

  // Check stock and apply the change in one database operation, even under concurrent requests.
  const batch = await Batch.findOneAndUpdate(
    {
      _id: id,
      recalled: { $ne: true },
      expiryDate: { $gte: dateOnly() },
      quantity:
        change < 0 ? { $gte: -change } : { $lte: MAX_QUANTITY - change },
    },
    {
      $push: {
        movements: {
          kind: "adjust",
          change,
          actor: req.staff._id,
          at: new Date(),
        },
      },
      $inc: { quantity: change },
      $set: { updatedBy: req.staff._id },
    },
    { returnDocument: "after" },
  );

  if (batch) return res.json(describe(batch));
  if (!(await Batch.exists({ _id: id }))) {
    return res.status(404).json({ error: "Batch not found." });
  }
  res.status(409).json({
    error: "Batch expired or quantity would be outside the allowed range.",
  });
}

export function purchases(req, res) {
  const filter = { supplier: { $exists: true } };
  if (req.query.supplierId)
    filter.supplier = objectId.parse(req.query.supplierId);
  return list(
    req,
    res,
    Batch.find(filter).select(
      "supplier medicine batchNumber expiryDate received reference costMinor createdAt",
    ),
  );
}
