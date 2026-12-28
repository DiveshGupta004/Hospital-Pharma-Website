import mongoose from "mongoose";
import { z } from "zod";
import { pagination } from "../validation.js";
const id = mongoose.Schema.Types.ObjectId;
function model(name, fields) {
  return mongoose.model(
    name,
    new mongoose.Schema(fields, { timestamps: true, versionKey: false }),
  );
}
export const Supplier = model("Supplier", {
  name: String,
  email: String,
  phone: String,
  address: String,
  archived: { type: Boolean, default: false },
});
export const Website = model("Website", {
  _id: String,
  hospital: String,
  logoUrl: String,
  address: String,
  email: String,
  phone: String,
  hours: String,
  gallery: [String],
  testimonials: [String],
  emergency: String,
  services: [String],
  profiles: [{ name: String, title: String, imageUrl: String }],
  announcements: [String],
});
export const Sale = model("Sale", {
  reference: { type: String, unique: true },
  invoiceNumber: { type: String, unique: true, sparse: true },
  gstin: String,
  licence: String,
  exchangeFor: String,
  requestId: id,
  interstate: Boolean,
  reminderDate: String,
  actor: id,
  patient: id,
  discountBps: Number,
  inclusive: Boolean,
  address: String,
  phone: String,
  payments: [
    {
      method: String,
      amountMinor: Number,
      at: Date,
      actor: id,
      reference: String,
    },
  ],
  totalMinor: Number,
  currency: String,
  hospital: String,
  items: [
    {
      batch: id,
      batchNumber: String,
      hsn: String,
      medicine: id,
      name: String,
      quantity: Number,
      priceMinor: Number,
      costMinor: Number,
      taxMinor: Number,
      gstBps: Number,
      discountMinor: Number,
      lineMinor: Number,
      returned: { type: Number, default: 0 },
    },
  ],
  refunds: [
    {
      actor: id,
      batch: id,
      quantity: Number,
      amountMinor: Number,
      replacement: id,
      reason: String,
      at: Date,
      reference: String,
    },
  ],
});
export const Audit = model("Audit", {
  actor: id,
  method: String,
  path: String,
  status: Number,
});
const pending = new Set();
export async function flushAudit() {
  await Promise.allSettled([...pending]);
}
export function audit(req, res, next) {
  if (
    req.method !== "GET" ||
    req.path.startsWith("/enquiries") ||
    req.path.includes("/invoice")
  ) {
    const path = req.path;
    res.once("finish", () => {
      const write = Audit.create({
        actor: req.staff?._id || res.locals.actor,
        method: req.method,
        path: path.slice(0, 160),
        status: res.statusCode,
      }).catch(() => console.error("Audit write failed"));
      pending.add(write);
      write.finally(() => pending.delete(write));
    });
  }
  next();
}
export function fail(publicStatus, message) {
  throw Object.assign(new Error(message), { publicStatus });
}
export function found(item) {
  if (!item) fail(404, "Record not found.");
  return item;
}
export async function list(req, res, query) {
  const { page, limit } = z.object(pagination).parse(req.query);
  const items = await query
    .sort({ _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  res.json({ page, limit, items });
}
export const money = z.int().min(0).max(100000000);
export const imageUrl = z.url({ protocol: /^https$/ }).max(1024);
export const nonempty = (s) =>
  s
    .partial()
    .refine((x) => Object.keys(x).length > 0, "Supply a field to update.");
export const Expense = model("Expense", {
  history: [
    {
      day: String,
      category: String,
      note: String,
      amountMinor: Number,
      actor: id,
      at: Date,
      reason: String,
    },
  ],
  actor: id,
  day: String,
  category: String,
  note: String,
  amountMinor: Number,
  reference: { type: String, unique: true },
});
export const Register = model("Register", {
  actor: id,
  active: { type: String, unique: true, sparse: true },
  start: Date,
  end: Date,
  opening: Number,
  counted: Number,
  expected: Number,
});
export const Manufacturer = model("Manufacturer", {
  name: { type: String, unique: true },
  contact: String,
  active: Boolean,
});
export const InvoiceSeries = model("InvoiceSeries", {
  _id: String,
  prefix: { type: String, default: "PH" },
  last: { type: Number, default: 0 },
  gstin: String,
  licence: String,
});
