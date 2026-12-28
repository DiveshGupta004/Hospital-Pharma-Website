import { Router } from "express";
import { z } from "zod";
import {
  Expense,
  Register,
  Sale,
  fail,
  found,
  list,
  money,
} from "../models/Operations.js";
import { permission, requireAdmin, requireStaff } from "../middleware/auth.js";
import { text, objectId } from "../validation.js";
import { day } from "../controllers/reports.js";
const r = Router();
r.use(requireStaff);
r.get("/expenses", requireAdmin, (req, res) => list(req, res, Expense.find()));
r.post("/expenses", requireAdmin, async (req, res) => {
  const d = z
    .strictObject({
      day: z.iso.date().refine((x) => x <= day()),
      category: text(60),
      note: text(160),
      amountMinor: money.positive(),
      reference: z.uuid(),
    })
    .parse(req.body);
  res.status(201).json(await Expense.create({ ...d, actor: req.staff.id }));
});
r.use(permission("canBill"));
r.get("/register", (req, res) =>
  list(
    req,
    res,
    Register.find(req.staff.role === "admin" ? {} : { actor: req.staff.id }),
  ),
);
r.post("/register", async (req, res) => {
  const { opening } = z.strictObject({ opening: money }).parse(req.body);
  res
    .status(201)
    .json(
      await Register.create({
        opening,
        actor: req.staff.id,
        active: req.staff.id,
        start: new Date(),
      }),
    );
});
r.post("/register/:id/close", async (req, res) => {
  const { counted } = z
    .strictObject({ counted: z.int().nonnegative() })
    .parse(req.body);
  const actor = req.staff.id,
    filter = { _id: objectId.parse(req.params.id), active: actor };
  const drawer = found(await Register.findOne(filter));
  const end = new Date();
  const [row] = await Sale.aggregate([
    { $match: { currency: "INR" } },
    { $unwind: "$payments" },
    {
      $match: {
        "payments.actor": req.staff._id,
        "payments.method": "Cash",
        "payments.at": { $gte: drawer.start, $lt: end },
      },
    },
    { $group: { _id: null, total: { $sum: "$payments.amountMinor" } } },
  ]);
  const expected = drawer.opening + (row?.total || 0);
  if (!Number.isSafeInteger(expected)) fail(400, "Amount too large");
  res.json(
    found(
      await Register.findOneAndUpdate(
        filter,
        { $set: { end, counted, expected }, $unset: { active: 1 } },
        { returnDocument: "after" },
      ),
    ),
  );
});
export default r;
