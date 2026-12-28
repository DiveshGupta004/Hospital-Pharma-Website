import mongoose from "mongoose";
const id = mongoose.Schema.Types.ObjectId;
const make = (name, fields) =>
  mongoose.model(
    name,
    new mongoose.Schema(fields, { timestamps: true, versionKey: false }),
  );
export const Picture = make("Picture", {
  owner: { type: String, unique: true },
  image: Buffer,
});
export const Patient = make("Patient", {
  creditLimit: Number,
  creditVersion: Number,
  name: String,
  email: { type: String, unique: true },
  resetHash: { type: String, select: false },
  resetUntil: Date,
  passwordHash: { type: String, select: false },
  phone: String,
  sessionHash: { type: String, select: false },
  until: Date,
});
export const Request = make("CareRequest", {
  patient: { type: id, ref: "Patient" },
  kind: String,
  cancelledAt: Date,
  cancelledBy: String,
  cancelledById: id,
  readyAt: Date,
  reviewedAt: Date,
  dispensedAt: Date,
  invoice: id,
  lines: [{ medicine: id, quantity: Number }],
  reason: String,
  note: String,
  image: { type: Buffer, select: false },
  sale: id,
  status: { type: String, default: "Pending" },
  reviewer: id,
});
export const Photo = make("Photo", {
  medicine: { type: id, unique: true },
  image: Buffer,
});
export const Shift = make("Shift", {
  staff: { type: id, ref: "Staff" },
  start: Date,
  end: Date,
  open: { type: String, unique: true, sparse: true },
});
export const Order = make("Order", {
  supplier: id,
  medicine: id,
  reference: { type: String, unique: true },
  quantity: Number,
  costMinor: Number,
  status: String,
  paidMinor: { type: Number, default: 0 },
  payments: [
    { credit: Boolean, amount: Number, at: Date, actor: id, reference: String },
  ],
});
