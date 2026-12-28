import Batch from "../models/Batch.js";
import { z } from "zod";
import Medicine from "../models/Medicine.js";
import { found, imageUrl, money, nonempty } from "../models/Operations.js";
import { text, pagination, objectId } from "../validation.js";

const details = z.strictObject({
  name: text(120),
  strength: text(50),
  form: text(50),
  manufacturer: text(120),
  category: text(80).optional(),
  rack: text(40).optional(),
  shelf: text(40).optional(),
  hsn: z
    .string()
    .regex(/^(?:[0-9]{4}|[0-9]{6}|[0-9]{8})$/)
    .optional(),
  description: text(1500).optional(),
  imageUrl: imageUrl.optional(),
  priceMinor: money.optional(),
  lowStock: z.int().min(0).max(1000000).optional(),
});
const active = { archived: { $ne: true } };
const fields =
  "name strength form manufacturer category description imageUrl priceMinor";
export async function createMedicine(req, res) {
  res.status(201).json(await Medicine.create(details.parse(req.body)));
}
export async function listMedicines(req, res) {
  const { page, limit, q, category, form, minPrice, maxPrice } = z
    .strictObject({
      ...pagination,
      q: text(80).optional(),
      category: text(80).optional(),
      form: text(50).optional(),
      minPrice: z.coerce.number().pipe(money).optional(),
      maxPrice: z.coerce.number().pipe(money).optional(),
    })
    .parse(req.query);
  const filter = { ...active };
  if (q) {
    const search = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [
      { name: search },
      { manufacturer: search },
      { category: search },
    ];
  }
  if (category) filter.category = category;
  if (form) filter.form = form;
  if (minPrice !== undefined || maxPrice !== undefined)
    filter.priceMinor = { $gte: minPrice ?? 0, $lte: maxPrice ?? 100000000 };
  const items = await Medicine.find(filter)
    .select(req.staff ? fields + " rack shelf hsn lowStock" : fields)
    .sort({ name: 1, _id: 1 })
    .skip((page - 1) * limit)
    .limit(limit);
  res.json({ items, page, limit });
}
export async function one(req, res) {
  const available = Boolean(
    await Batch.exists({
      recalled: { $ne: true },
      medicine: objectId.parse(req.params.id),
      quantity: { $gt: 0 },
      expiryDate: { $gte: new Date().toISOString().slice(0, 10) },
    }),
  );
  res.json({
    ...found(
      await Medicine.findOne({
        ...active,
        _id: objectId.parse(req.params.id),
      }).select(fields),
    ).toObject(),
    available,
  });
}
export async function update(req, res) {
  const patch =
    req.method === "DELETE"
      ? { archived: true }
      : nonempty(details).parse(req.body);
  res.json(
    found(
      await Medicine.findOneAndUpdate(
        { ...active, _id: objectId.parse(req.params.id) },
        patch,
        { returnDocument: "after" },
      ),
    ),
  );
}
export async function categories(req, res) {
  res.json(await Medicine.distinct("category", active));
}
