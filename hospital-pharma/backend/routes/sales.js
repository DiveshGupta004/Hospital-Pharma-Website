import { Router } from "express";
import mongoose from "mongoose";
import PDFDocument from "pdfkit";
import { z } from "zod";
import Batch from "../models/Batch.js";
import Medicine from "../models/Medicine.js";
import { Sale, Website, found, fail, list } from "../models/Operations.js";
import { objectId, text } from "../validation.js";
import { requireStaff, requireAdmin } from "../middleware/auth.js";
import { day } from "../controllers/reports.js";

const router = Router();
router.use(requireStaff);
const item = z.strictObject({
  batchId: objectId.toLowerCase(),
  quantity: z.int().positive().max(1000000),
});
const reference = z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/);
const currency = () =>
  z
    .string()
    .regex(/^[A-Z]{3}$/)
    .parse(process.env.CURRENCY || "USD");
router.get("/", (req, res) => list(req, res, Sale.find()));
router.post("/", async (req, res) => {
  const data = z
    .strictObject({ reference, items: z.array(item).min(1).max(20) })
    .parse(req.body);
  if (new Set(data.items.map((x) => x.batchId)).size !== data.items.length)
    fail(400, "Combine duplicate batches.");
  const actor = req.staff._id;
  const bill = await mongoose.connection.transaction(async (session) => {
    if (await Sale.exists({ reference: data.reference }).session(session))
      fail(409, "Sale reference already used.");
    const site = await Website.findById("public").session(session);
    const sale = new Sale({
      actor,
      reference: data.reference,
      totalMinor: 0,
      currency: currency(),
      hospital: site?.hospital || "Hospital Pharmacy",
    });
    for (const { batchId, quantity } of data.items) {
      const batch = await Batch.findOneAndUpdate(
        {
          _id: batchId,
          quantity: { $gte: quantity },
          expiryDate: { $gte: day() },
        },
        {
          $inc: { quantity: -quantity },
          $set: { updatedBy: actor },
          $push: {
            movements: {
              kind: "sale",
              actor,
              change: -quantity,
              at: new Date(),
              sale: sale._id,
            },
          },
        },
        { session },
      ).select("medicine batchNumber");
      if (!batch) fail(409, "Missing, expired or insufficient stock.");
      const med = await Medicine.findOne({
        _id: batch.medicine,
        archived: { $ne: true },
      }).session(session);
      if (!med?.priceMinor) fail(409, "Medicine must be active and priced.");
      sale.items.push({
        batch: batchId,
        batchNumber: batch.batchNumber,
        name: [med.name, med.strength, med.form].join(" "),
        quantity,
        priceMinor: med.priceMinor,
      });
      sale.totalMinor += quantity * med.priceMinor;
    }
    await sale.save({ session });
    return sale;
  });
  res.status(201).json(bill);
});
router.post("/:id/returns", requireAdmin, async (req, res) => {
  const {
    quantity,
    batchId,
    reason,
    reference: ref,
  } = item.extend({ reference, reason: text(200) }).parse(req.body);
  const id = objectId.parse(req.params.id);
  const sale = found(await Sale.findById(id));
  const line = found(sale.items.find((x) => String(x.batch) === batchId));
  const refund = {
    reference: ref,
    batch: batchId,
    actor: req.staff._id,
    quantity,
    amountMinor: quantity * line.priceMinor,
    reason,
    at: new Date(),
  };
  // Returned goods stay outside sellable stock pending physical review.
  const updated = await Sale.findOneAndUpdate(
    {
      _id: id,
      "refunds.reference": { $ne: ref },
      items: {
        $elemMatch: {
          batch: batchId,
          returned: { $lte: line.quantity - quantity },
        },
      },
    },
    { $inc: { "items.$.returned": quantity }, $push: { refunds: refund } },
    { returnDocument: "after" },
  );
  if (!updated) fail(409, "Duplicate return or excessive quantity.");
  res.json(updated);
});
router.get("/revenue", requireAdmin, async (req, res) => {
  const { period, from, to } = z
    .strictObject({
      period: z.enum(["day", "month"]).default("day"),
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
    })
    .parse(req.query);
  if (from && to && from > to) fail(400, "Invalid date range.");
  const totals = new Map();
  function record(at, currency, gross, refund) {
    const date = at.toISOString().slice(0, 10);
    if ((from && date < from) || (to && date > to)) return;
    const bucket = date.slice(0, period === "month" ? 7 : 10);
    const key = bucket + currency;
    const row = totals.get(key) ?? {
      period: bucket,
      currency,
      grossMinor: 0,
      refundMinor: 0,
      netMinor: 0,
    };
    row.grossMinor += gross;
    row.refundMinor += refund;
    row.netMinor += gross - refund;
    totals.set(key, row);
  }
  for await (const sale of Sale.find()
    .select("currency totalMinor createdAt refunds")
    .cursor()) {
    record(sale.createdAt, sale.currency, sale.totalMinor, 0);
    for (const refund of sale.refunds)
      record(refund.at, sale.currency, 0, refund.amountMinor);
  }
  res.json({
    items: [...totals.values()].sort((a, b) =>
      a.period.localeCompare(b.period),
    ),
  });
});
router.get("/:id", async (req, res) =>
  res.json(found(await Sale.findById(objectId.parse(req.params.id)))),
);
router.get("/:id/invoice", async (req, res) => {
  const sale = found(await Sale.findById(objectId.parse(req.params.id)));
  const doc = new PDFDocument({ size: "A4", margin: 48 });
  const money = (n) => sale.currency + " " + (n / 100).toFixed(2);
  res.type("application/pdf").attachment("invoice-" + sale.id + ".pdf");
  doc.pipe(res);
  doc.fillColor("#075d60").fontSize(20).text(sale.hospital);
  doc
    .moveDown()
    .fontSize(15)
    .text("Invoice " + sale.reference);
  doc
    .fillColor("#374151")
    .fontSize(10)
    .text(sale.createdAt.toISOString() + "    /    " + sale.id)
    .moveDown();
  for (const line of sale.items) {
    if (doc.y > 670) doc.addPage();
    doc.font("Helvetica-Bold").fontSize(11).text(line.name);
    doc
      .font("Helvetica")
      .fontSize(10)
      .text("Batch " + line.batchNumber);
    doc
      .text(
        line.quantity +
          " x " +
          money(line.priceMinor) +
          " = " +
          money(line.quantity * line.priceMinor),
      )
      .moveDown();
  }
  if (doc.y > 680) doc.addPage();
  const refunded = sale.refunds.reduce((sum, r) => sum + r.amountMinor, 0);
  doc
    .fontSize(12)
    .text("Gross   " + money(sale.totalMinor), { align: "right" });
  doc.text("Refunds   " + money(refunded), { align: "right" });
  doc
    .fillColor("#075d60")
    .font("Helvetica-Bold")
    .fontSize(15)
    .text("Net   " + money(sale.totalMinor - refunded), { align: "right" });
  doc.end();
});
export default router;
