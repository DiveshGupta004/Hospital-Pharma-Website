import { Router } from "express";
import { z } from "zod";
import { requireStaff, requireAdmin, permission } from "../middleware/auth.js";
import {
  found,
  fail,
  Sale,
  Expense,
  Manufacturer,
  InvoiceSeries,
  money,
  list,
} from "../models/Operations.js";
import { Order, Patient } from "../models/Care.js";
import Batch from "../models/Batch.js";
import Medicine from "../models/Medicine.js";
import { objectId, text } from "../validation.js";
import { day } from "../controllers/reports.js";
const r = Router();
const id = (req) => objectId.parse(req.params.id);
r.use(requireStaff);
r.get("/makers", permission("canStock"), (req, res) =>
  list(req, res, Manufacturer.find()),
);
const maker = z.strictObject({
  name: text(120),
  contact: z.string().trim().max(150).default(""),
  active: z.boolean().default(true),
});
r.post("/makers", requireAdmin, async (req, res) =>
  res.status(201).json(await Manufacturer.create(maker.parse(req.body))),
);
r.put("/makers/:id", requireAdmin, async (req, res) => {
  const body = maker.parse(req.body);
  const result = await Manufacturer.db.transaction(async (session) => {
    const old = found(
      await Manufacturer.findByIdAndUpdate(id(req), body, {
        session,
        returnDocument: "before",
      }),
    );
    if (old.name !== body.name)
      await Medicine.updateMany(
        { manufacturer: old.name },
        { manufacturer: body.name },
        { session },
      );
    return body;
  });
  res.json(result);
});
r.post("/recalls/:id", permission("canStock"), async (req, res) => {
  const { reason, recall } = z
    .strictObject({ reason: text(180), recall: z.boolean() })
    .parse(req.body);
  if (!recall && req.staff.role !== "admin")
    fail(403, "Administrator release required.");
  const actor = req.staff.id;
  const updated = await Batch.findOneAndUpdate(
    { _id: id(req), recalled: recall ? { $ne: true } : true },
    {
      $set: { recalled: recall, recallReason: reason, updatedBy: actor },
      $push: {
        movements: {
          actor,
          at: new Date(),
          kind: recall ? "recall" : "release",
          change: 0,
          reason,
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) fail(409, "Batch status changed. Refresh.");
  res.json({ ok: true });
});
r.get("/recalls/:id/sales", requireAdmin, async (req, res) =>
  list(
    req,
    res,
    Sale.find({ "items.batch": id(req) }).select(
      "patient invoiceNumber reference createdAt",
    ),
  ),
);
r.use(requireAdmin);
r.get("/series", async (req, res) =>
  res.json((await InvoiceSeries.findById("main")) || { prefix: "PH", last: 0 }),
);
r.put("/series", async (req, res) => {
  const body = z
    .strictObject({
      prefix: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9-]{1,10}$/),
      gstin: z
        .union([
          z.literal(""),
          z
            .string()
            .trim()
            .toUpperCase()
            .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/),
        ])
        .default(""),
      licence: z.string().trim().max(80).default(""),
    })
    .parse(req.body);
  res.json(
    await InvoiceSeries.findByIdAndUpdate(
      "main",
      { $set: body },
      { upsert: true, returnDocument: "after" },
    ),
  );
});
r.get("/customers", (req, res) =>
  list(req, res, Patient.find().select("name creditLimit")),
);
r.patch("/customers/:id", async (req, res) => {
  const { creditLimit } = z
    .strictObject({ creditLimit: money.nullable() })
    .parse(req.body);
  res.json(
    found(
      await Patient.findByIdAndUpdate(
        id(req),
        { creditLimit },
        { returnDocument: "after" },
      ).select("name creditLimit"),
    ),
  );
});
r.patch("/expenses/:id", async (req, res) => {
  const {
    day: date,
    amountMinor,
    category,
    note,
    reason,
    version,
  } = z
    .strictObject({
      day: z.iso.date().refine((x) => x <= day()),
      amountMinor: money.positive(),
      category: text(60),
      note: text(160),
      reason: text(180),
      version: z.iso.datetime(),
    })
    .parse(req.body);
  const old = found(await Expense.findById(id(req)));
  const updated = await Expense.findOneAndUpdate(
    { _id: old.id, updatedAt: new Date(version) },
    {
      $set: { day: date, amountMinor, category, note },
      $push: {
        history: {
          day: old.day,
          category: old.category,
          note: old.note,
          amountMinor: old.amountMinor,
          actor: req.staff.id,
          at: new Date(),
          reason,
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) fail(409, "Expense changed. Refresh before editing.");
  res.json(updated);
});
r.post("/settle/:id", async (req, res) => {
  const { movement, order, reference, amountMinor } = z
    .strictObject({
      movement: objectId,
      order: objectId.optional(),
      reference: text(60),
      amountMinor: money.positive(),
    })
    .parse(req.body);
  const actor = req.staff.id,
    at = new Date();
  await Batch.db.transaction(async (session) => {
    const b = found(await Batch.findById(id(req)).session(session));
    const m = found(b.movements.id(movement));
    if (!b.supplier || m.kind !== "supplier return" || m.settlement)
      fail(409, "Check the return and settlement status.");
    if (order) {
      const updated = await Order.findOneAndUpdate(
        {
          _id: order,
          supplier: b.supplier,
          status: "Received",
          "payments.reference": { $ne: reference },
          $expr: {
            $lte: [
              { $add: ["$paidMinor", amountMinor] },
              { $multiply: ["$quantity", "$costMinor"] },
            ],
          },
        },
        {
          $inc: { paidMinor: amountMinor },
          $push: {
            payments: {
              amount: amountMinor,
              reference,
              at,
              actor,
              credit: true,
            },
          },
        },
        { session },
      );
      if (!updated) fail(409, "Check supplier, reference and order balance.");
    }
    m.settlement = { amountMinor, order, reference, at, actor };
    await b.save({ session });
  });
  res.json({ ok: true });
});
export default r;
