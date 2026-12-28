import { Picture, Patient, Request } from "../models/Care.js";
import { quote, balance, portion } from "../models/pricing.js";
import { permission } from "../middleware/auth.js";
import { InvoiceSeries } from "../models/Operations.js";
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
const currency = () => "INR";
router.get("/", (req, res) => list(req, res, Sale.find()));
const rate = z.int().min(0).max(10000).default(0);
const method = z.enum(["Cash", "UPI", "Card"]);
router.post("/", permission("canBill"), async (req, res) => {
  const data = z
    .strictObject({
      reference,
      patient: objectId.optional(),
      requestId: objectId.optional(),
      interstate: z.boolean().default(false),
      discountBps: rate,
      inclusive: z.boolean().default(true),
      paidBy: method.optional(),
      split: z
        .array(z.strictObject({ method, amountMinor: z.int().positive() }))
        .min(2)
        .max(3)
        .optional(),
      exchange: z
        .strictObject({ sale: objectId, refund: reference })
        .optional(),
      expectedMinor: z.int().nonnegative().optional(),
      expectedCurrency: z.string().optional(),
      items: z
        .array(item.extend({ gstBps: rate }))
        .min(1)
        .max(20),
    })
    .parse(req.body);
  if (new Set(data.items.map((x) => x.batchId)).size !== data.items.length)
    fail(400, "Combine duplicate batches.");
  const actor = req.staff._id;
  const bill = await mongoose.connection.transaction(async (session) => {
    if (await Sale.exists({ reference: data.reference }).session(session))
      fail(409, "Sale reference already used.");
    const site = await Website.findById("public").session(session);
    if (data.patient)
      found(await Patient.exists({ _id: data.patient }).session(session));
    const sale = new Sale({
      patient: data.patient,
      requestId: data.requestId,
      interstate: data.interstate,
      discountBps: data.discountBps,
      inclusive: data.inclusive,
      address: site?.address,
      phone: site?.phone,
      actor,
      reference: data.reference,
      totalMinor: 0,
      currency: currency(),
      hospital: site?.hospital || "Hospital Pharmacy",
    });
    for (const { batchId, quantity, gstBps } of data.items) {
      const batch = await Batch.findOneAndUpdate(
        {
          _id: batchId,
          recalled: { $ne: true },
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
      ).select("medicine batchNumber costMinor");
      if (!batch)
        fail(409, "Missing, expired, recalled or insufficient stock.");
      const med = await Medicine.findOne({
        _id: batch.medicine,
        archived: { $ne: true },
      }).session(session);
      if (!med?.priceMinor) fail(409, "Medicine must be active and priced.");
      const [discountMinor, , taxMinor, lineMinor] = quote(
        med.priceMinor,
        quantity,
        data.discountBps,
        gstBps,
        data.inclusive,
      );
      sale.items.push({
        medicine: med._id,
        hsn: med.hsn,
        discountMinor,
        taxMinor,
        lineMinor,
        gstBps,
        costMinor: batch.costMinor,
        batch: batchId,
        batchNumber: batch.batchNumber,
        name: [med.name, med.strength, med.form].join(" "),
        quantity,
        priceMinor: med.priceMinor,
      });
      sale.totalMinor += lineMinor;
    }
    if (
      (data.expectedMinor !== undefined &&
        data.expectedMinor !== sale.totalMinor) ||
      (data.expectedCurrency && data.expectedCurrency !== sale.currency)
    )
      fail(409, "Prices or currency changed. Refresh and review the sale.");
    if (data.paidBy && sale.totalMinor)
      sale.payments.push({
        actor,
        method: data.paidBy,
        amountMinor: sale.totalMinor,
        at: new Date(),
        reference: data.reference,
      });
    if (data.split) {
      if (
        data.paidBy ||
        new Set(data.split.map((p) => p.method)).size !== data.split.length ||
        data.split.reduce((n, x) => n + x.amountMinor, 0) !== sale.totalMinor
      )
        fail(400, "Split payments must match the total with distinct methods.");
      for (const p of data.split)
        sale.payments.push({
          ...p,
          actor,
          at: new Date(),
          reference: data.reference + "-" + p.method,
        });
    }
    if (data.exchange) {
      if (req.staff.role !== "admin") fail(403, "Administrator required.");
      const previous = await Sale.findOneAndUpdate(
        {
          _id: data.exchange.sale,
          currency: "INR",
          patient: sale.patient ?? null,
          refunds: {
            $elemMatch: {
              reference: data.exchange.refund,
              replacement: { $exists: false },
            },
          },
        },
        { $set: { "refunds.$.replacement": sale._id } },
        { session },
      );
      if (!previous)
        fail(
          409,
          "Check the original return, currency and patient. A return can be exchanged once.",
        );
      sale.exchangeFor = previous.reference;
    }
    if (data.requestId) {
      if (
        !data.patient ||
        data.exchange ||
        (req.staff.role !== "admin" && req.staff.canReview === false)
      )
        fail(403, "Review access and matching patient required.");
      const request = await Request.findOneAndUpdate(
        {
          _id: data.requestId,
          patient: data.patient,
          status: "Ready for pickup",
        },
        { status: "Dispensed", invoice: sale._id, dispensedAt: new Date() },
        { session },
      );
      if (!request)
        fail(409, "This prescription is no longer ready for pickup.");
      const totals = new Map();
      for (const item of sale.items)
        totals.set(
          String(item.medicine),
          (totals.get(String(item.medicine)) || 0) + item.quantity,
        );
      if (
        totals.size !== request.lines.length ||
        request.lines.some((x) => totals.get(String(x.medicine)) !== x.quantity)
      )
        fail(409, "Match the reviewed medicines and quantities.");
    }
    if (sale.patient && balance(sale) > 0) {
      const customer = found(
        await Patient.findByIdAndUpdate(
          sale.patient,
          { $inc: { creditVersion: 1 } },
          { session, returnDocument: "after" },
        ),
      );
      if (customer.creditLimit != null) {
        const unpaid = await Sale.find({
          patient: sale.patient,
          currency: "INR",
        })
          .select("totalMinor payments refunds")
          .session(session);
        if (
          unpaid.reduce((n, s) => n + Math.max(0, balance(s)), balance(sale)) >
          customer.creditLimit
        )
          fail(
            409,
            "Customer credit limit exceeded. Collect payment or review the limit.",
          );
      }
    }
    const series = await InvoiceSeries.findByIdAndUpdate(
      "main",
      { $inc: { last: 1 } },
      { session, upsert: true, returnDocument: "after" },
    );
    sale.invoiceNumber =
      (series.prefix || "PH") + "-" + String(series.last).padStart(5, "0");
    sale.gstin = series.gstin;
    sale.licence = series.licence;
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
  if (quantity + line.returned > line.quantity) fail(409, "Excessive return.");
  const value = line.lineMinor ?? line.priceMinor * line.quantity;
  const refund = {
    reference: ref,
    batch: batchId,
    actor: req.staff._id,
    quantity,
    amountMinor:
      portion(value, line.returned + quantity, line.quantity) -
      portion(value, line.returned, line.quantity),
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
          returned: line.returned,
        },
      },
    },
    { $inc: { "items.$.returned": quantity }, $push: { refunds: refund } },
    { returnDocument: "after" },
  );
  if (!updated) fail(409, "Duplicate return or excessive quantity.");
  res.json(updated);
});
router.post("/:id/payments", permission("canBill"), async (req, res) => {
  const data = z
    .strictObject({
      reference,
      method,
      amountMinor: z.int().positive().optional(),
    })
    .parse(req.body);
  const sale = found(await Sale.findById(objectId.parse(req.params.id)));
  const due = balance(sale);
  if (data.amountMinor && data.amountMinor > due)
    fail(400, "Amount exceeds outstanding balance.");
  const amountMinor = data.amountMinor ?? due;
  if (!amountMinor || sale.payments.some((x) => x.reference === data.reference))
    fail(409, "Already settled or duplicate payment.");
  const updated = await Sale.findOneAndUpdate(
    {
      _id: sale._id,
      $expr: {
        $and: [
          {
            $eq: [
              { $size: { $ifNull: ["$payments", []] } },
              sale.payments.length,
            ],
          },
          {
            $eq: [
              { $size: { $ifNull: ["$refunds", []] } },
              sale.refunds.length,
            ],
          },
        ],
      },
    },
    {
      $push: {
        payments: {
          ...data,
          actor: req.staff._id,
          amountMinor,
          at: new Date(),
        },
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) fail(409, "Payment changed. Refresh.");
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
  return invoice(sale, res);
});
export async function invoice(sale, res) {
  const branding = await Picture.findOne({ owner: "logo" });
  const doc = new PDFDocument({ size: "A4", margin: 48 });
  const money = (n) => sale.currency + " " + (n / 100).toFixed(2);
  res.type("application/pdf").attachment("invoice-" + sale.id + ".pdf");
  doc.pipe(res);
  doc
    .rect(48, 48, 34, 34)
    .fill("#2157cc")
    .rect(62, 54, 6, 22)
    .fill("white")
    .rect(54, 62, 22, 6)
    .fill("white");
  if (branding) doc.image(branding.image, 48, 48, { width: 34, height: 34 });
  doc.text("", 48, 92);
  doc.fillColor("#075d60").fontSize(20).text(sale.hospital);
  doc
    .fontSize(10)
    .text([sale.address, sale.phone].filter(Boolean).join("  |  "));
  doc
    .moveDown()
    .fontSize(15)
    .text("Invoice " + (sale.invoiceNumber || sale.reference))
    .fontSize(10)
    .text(
      [
        sale.gstin && "GSTIN " + sale.gstin,
        sale.licence && "Drug licence " + sale.licence,
      ]
        .filter(Boolean)
        .join("    "),
    )
    .fontSize(10)
    .text(
      "UTC " +
        sale.createdAt.toISOString().slice(0, 10) +
        "    " +
        (sale.interstate == null
          ? "GST"
          : sale.interstate
            ? "Interstate"
            : "Intra-state"),
    );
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
      .text(
        "Batch " + line.batchNumber + "    HSN " + (line.hsn || "Not entered"),
      );
    const tax = line.taxMinor || 0,
      half = Math.floor(tax / 2);
    if (sale.interstate != null)
      doc.text(
        sale.interstate
          ? "IGST " + money(tax)
          : "CGST " + money(half) + "    SGST " + money(tax - half),
      );
    doc
      .text(
        line.quantity +
          " x " +
          money(line.priceMinor) +
          " = " +
          money(line.quantity * line.priceMinor),
      )
      .text(
        "Discount " +
          money(line.discountMinor || 0) +
          "    GST " +
          (line.gstBps || 0) / 100 +
          "% " +
          money(line.taxMinor || 0) +
          "    Line total " +
          money(line.lineMinor ?? line.quantity * line.priceMinor),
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
  doc
    .fontSize(10)
    .text(
      sale.inclusive === false
        ? "GST added after discount"
        : "GST included where applicable",
    );
  for (const p of sale.payments)
    doc.text(
      p.at.toISOString() + "   " + p.method + "   " + money(p.amountMinor),
    );
  doc.text(
    (balance(sale) < 0 ? "Refund owed  " : "Balance due  ") +
      money(Math.abs(balance(sale))),
  );
  doc.end();
}
export default router;
