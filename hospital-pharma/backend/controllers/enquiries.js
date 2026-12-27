import { z } from "zod";
import Enquiry from "../models/Enquiry.js";
import { email, objectId, pagination, text } from "../validation.js";

const contact = z.strictObject({ name: text(100), email, message: text(1000) });
const status = z.enum(["new", "resolved"]);
const filters = z.strictObject({ ...pagination, status: status.optional() });

export async function submitEnquiry(req, res) {
  const details = contact.parse(req.body);
  await Enquiry.create(details);
  res.status(201).json({ message: "Enquiry received." });
}

export async function listEnquiries(req, res) {
  const { page, limit, status } = filters.parse(req.query);
  const items = await Enquiry.find(status ? { status } : {})
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  res.json({ items, page, limit });
}

export async function updateEnquiry(req, res) {
  const id = objectId.parse(req.params.id);
  const fields = z.strictObject({ status }).parse(req.body);
  const updated = await Enquiry.findByIdAndUpdate(id, fields, {
    returnDocument: "after",
  });
  if (!updated) return res.status(404).json({ error: "Enquiry not found." });
  res.json(updated);
}
