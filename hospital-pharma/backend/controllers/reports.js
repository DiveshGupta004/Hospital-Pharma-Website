import { z } from "zod";
import Batch from "../models/Batch.js";
import Medicine from "../models/Medicine.js";
import Staff from "../models/Staff.js";
import Enquiry from "../models/Enquiry.js";
import { Supplier, found } from "../models/Operations.js";
import { pagination, objectId, text } from "../validation.js";
export const day = (days = 0) =>
  new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
async function inventory(days) {
  const medicines = await Medicine.find({ archived: { $ne: true } }).select(
    "name lowStock",
  );
  const stock = new Map(
    medicines.map((m) => [
      m.id,
      { id: m.id, name: m.name, threshold: m.lowStock, quantity: 0 },
    ]),
  );
  let available = 0,
    valueMinor = 0,
    unpricedUnits = 0;
  const expired = [],
    upcoming = [];
  const now = day(),
    end = day(days);
  const batches = Batch.find({ recalled: { $ne: true }, quantity: { $gt: 0 } })
    .select("medicine batchNumber expiryDate quantity costMinor")
    .sort({ expiryDate: 1 })
    .cursor();
  for await (const batch of batches) {
    if (batch.expiryDate < now) {
      expired.push(batch);
      continue;
    }
    if (batch.expiryDate <= end) upcoming.push(batch);
    const item = stock.get(String(batch.medicine));
    if (!item) continue;
    item.quantity += batch.quantity;
    available += batch.quantity;
    if (batch.costMinor == null) unpricedUnits += batch.quantity;
    else valueMinor += batch.quantity * batch.costMinor;
  }
  const low = [...stock.values()].filter(
    (item) => item.quantity <= item.threshold,
  );
  return {
    medicines: stock.size,
    available,
    valueMinor,
    unpricedUnits,
    low,
    expired,
    upcoming,
  };
}
export async function alerts(req, res) {
  const days = z.coerce
    .number()
    .int()
    .min(1)
    .max(365)
    .default(30)
    .parse(req.query.days);
  const { low, expired, upcoming } = await inventory(days);
  res.json({ days, low, expired, upcoming });
}
export async function dashboard(req, res) {
  const [stock, pharmacists, suppliers, pendingEnquiries] = await Promise.all([
    inventory(30),
    Staff.countDocuments({ role: "pharmacist", active: { $ne: false } }),
    Supplier.countDocuments({ archived: false }),
    Enquiry.countDocuments({ status: "new" }),
  ]);
  const { low, expired, upcoming, ...totals } = stock;
  res.json({
    ...totals,
    pharmacists,
    suppliers,
    pendingEnquiries,
    lowStock: low.length,
    expiredBatches: expired.length,
    expiredMedicines: new Set(expired.map((b) => String(b.medicine))).size,
    expiringBatches: upcoming.length,
  });
}
export async function history(req, res) {
  const { page, limit, batchId } = z
    .strictObject({ ...pagination, batchId: objectId.optional() })
    .parse(req.query);
  const items = await Batch.aggregate([
    ...(batchId
      ? [{ $match: { _id: new Batch.base.Types.ObjectId(batchId) } }]
      : []),
    { $unwind: "$movements" },
    { $sort: { "movements.at": -1, "movements._id": -1 } },
    { $skip: (page - 1) * limit },
    { $limit: limit },
    { $project: { batchNumber: 1, medicine: 1, movement: "$movements" } },
  ]);
  res.json({ page, limit, items });
}
export async function dispose(req, res) {
  const { reason } = z.strictObject({ reason: text(200) }).parse(req.body);
  const batch = found(
    await Batch.findOne({
      _id: objectId.parse(req.params.id),
      expiryDate: { $lt: day() },
      quantity: { $gt: 0 },
    }).select("quantity"),
  );
  const actor = req.staff._id;
  const updated = await Batch.findOneAndUpdate(
    { _id: batch.id, quantity: batch.quantity, expiryDate: { $lt: day() } },
    {
      $set: { quantity: 0, updatedBy: actor },
      $push: {
        movements: {
          kind: "disposal",
          actor,
          reason,
          change: -batch.quantity,
          at: new Date(),
        },
      },
    },
    { returnDocument: "after" },
  ).select("-movements");
  res.json(found(updated));
}
