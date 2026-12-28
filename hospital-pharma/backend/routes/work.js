import { Router } from "express";
import { z } from "zod";
import { Order, Shift } from "../models/Care.js";
import { found, Supplier, fail, money, list } from "../models/Operations.js";
import Medicine from "../models/Medicine.js";
import Batch from "../models/Batch.js";
import { requireStaff, requireAdmin } from "../middleware/auth.js";
import { objectId, text } from "../validation.js";
import { day } from "../controllers/reports.js";
const r = Router(),
  ref = text(60);
r.use(requireStaff);
r.get("/shifts", (req, res) =>
  list(
    req,
    res,
    Shift.find(
      req.staff.role === "admin" ? {} : { staff: req.staff.id },
    ).populate("staff", "email"),
  ),
);
r.post("/shifts", async (req, res) => {
  const { start } = z.strictObject({ start: z.boolean() }).parse(req.body);
  const open = req.staff.id;
  res.json(
    start
      ? await Shift.create({ staff: open, open, start: new Date() })
      : found(
          await Shift.findOneAndUpdate(
            { open },
            { $unset: { open: 1 }, end: new Date() },
            { returnDocument: "after" },
          ),
        ),
  );
});
r.use(requireAdmin);
r.get("/orders", (req, res) => list(req, res, Order.find()));
r.post("/orders", async (req, res) => {
  const body = z
    .strictObject({
      supplier: objectId,
      medicine: objectId,
      reference: ref,
      quantity: z.int().positive().max(1000000),
      costMinor: money.positive(),
    })
    .parse(req.body);
  found(await Supplier.exists({ _id: body.supplier, archived: false }));
  found(await Medicine.exists({ _id: body.medicine, archived: { $ne: true } }));
  res.status(201).json(await Order.create({ ...body, status: "Ordered" }));
});
r.post("/orders/:id/receive", async (req, res) => {
  const { batchNumber, expiryDate } = z
    .strictObject({
      batchNumber: text(60).toUpperCase(),
      expiryDate: z.iso.date().refine((d) => d >= day()),
    })
    .parse(req.body);
  const order = await Order.db.transaction(async (session) => {
    const o = found(
      await Order.findOneAndUpdate(
        { _id: objectId.parse(req.params.id), status: "Ordered" },
        { status: "Received" },
        { returnDocument: "after", session },
      ),
    );
    found(
      await Medicine.exists({
        _id: o.medicine,
        archived: { $ne: true },
      }).session(session),
    );
    const { medicine, supplier, costMinor, reference, quantity } = o;
    await Batch.create(
      [
        {
          medicine,
          supplier,
          costMinor,
          reference,
          quantity,
          received: quantity,
          batchNumber,
          expiryDate,
          updatedBy: req.staff.id,
          movements: [
            {
              kind: "purchase",
              change: quantity,
              actor: req.staff.id,
              at: new Date(),
            },
          ],
        },
      ],
      { session },
    );
    return o;
  });
  res.json(order);
});
r.post("/orders/:id/pay", async (req, res) => {
  const { amount, reference } = z
    .strictObject({ amount: money.positive(), reference: ref })
    .parse(req.body);
  const order = await Order.findOneAndUpdate(
    {
      _id: objectId.parse(req.params.id),
      status: "Received",
      "payments.reference": { $ne: reference },
      $expr: {
        $lte: [
          { $add: ["$paidMinor", amount] },
          { $multiply: ["$quantity", "$costMinor"] },
        ],
      },
    },
    {
      $inc: { paidMinor: amount },
      $push: {
        payments: { amount, reference, actor: req.staff.id, at: new Date() },
      },
    },
    { returnDocument: "after" },
  );
  if (!order) fail(409, "Check reference, receipt and outstanding balance.");
  res.json(order);
});
export default r;
