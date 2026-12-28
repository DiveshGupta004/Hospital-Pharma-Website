import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import Staff from "../models/Staff.js";
import {
  Supplier,
  Website,
  Audit,
  found,
  fail,
  list,
  imageUrl,
  nonempty,
} from "../models/Operations.js";
import { requireStaff, requireAdmin } from "../middleware/auth.js";
import { credentials, email, text, objectId } from "../validation.js";
import { dashboard, alerts, history, dispose } from "../controllers/reports.js";

const r = Router();
const admin = [requireStaff, requireAdmin];
const id = (req) => objectId.parse(req.params.id);
const after = { returnDocument: "after" };
const secure = rateLimit({ windowMs: 900000, limit: 12 });
const hash = (value) => createHash("sha256").update(value).digest("hex");
const password = credentials.shape.password;
const clearReset = { resetHash: 1, resetUntil: 1, resetRequestedAt: 1 };
const safe =
  "canBill canStock canReview name email role active resetRequestedAt createdAt";

r.get("/staff", ...admin, (req, res) =>
  list(req, res, Staff.find().select(safe)),
);
r.patch("/staff/:id", ...admin, async (req, res) => {
  const fields = nonempty(
    z.strictObject({
      name: text(100),
      email,
      active: z.boolean(),
      canBill: z.boolean(),
      canStock: z.boolean(),
      canReview: z.boolean(),
    }),
  ).parse(req.body);
  const changes = { $set: fields };
  if (fields.active === false || fields.email) {
    changes.$inc = { sessionVersion: 1 };
    changes.$unset = clearReset;
  }
  res.json(
    found(
      await Staff.findOneAndUpdate(
        { _id: id(req), role: "pharmacist" },
        changes,
        after,
      ).select(safe),
    ),
  );
});
r.post("/auth/change-password", requireStaff, secure, async (req, res) => {
  const data = z
    .strictObject({ currentPassword: password, newPassword: password })
    .parse(req.body);
  const user = await Staff.findById(req.staff.id).select("+passwordHash");
  if (!(await bcrypt.compare(data.currentPassword, user.passwordHash)))
    fail(401, "Incorrect password.");
  found(
    await Staff.findOneAndUpdate(
      { _id: user.id, passwordHash: user.passwordHash },
      {
        $set: { passwordHash: await bcrypt.hash(data.newPassword, 12) },
        $inc: { sessionVersion: 1 },
        $unset: clearReset,
      },
    ),
  );
  res.sendStatus(204);
});
r.post("/auth/forgot-password", secure, async (req, res) => {
  const fields = z.strictObject({ email }).parse(req.body);
  await Staff.updateOne(
    { ...fields, role: "pharmacist", active: { $ne: false } },
    { $set: { resetRequestedAt: new Date() } },
  );
  res
    .status(202)
    .json({ message: "Contact your administrator for identity verification." });
});
r.post("/staff/:id/reset-code", ...admin, async (req, res) => {
  const token = randomBytes(32).toString("hex");
  const resetUntil = new Date(Date.now() + 900000);
  found(
    await Staff.findOneAndUpdate(
      {
        _id: id(req),
        role: "pharmacist",
        active: { $ne: false },
        resetRequestedAt: { $exists: true },
      },
      {
        $set: { resetHash: hash(token), resetUntil },
        $unset: { resetRequestedAt: 1 },
      },
    ),
  );
  res.json({ token, resetUntil });
});
r.post("/auth/reset-password", secure, async (req, res) => {
  const data = z
    .strictObject({ token: z.string().length(64), newPassword: password })
    .parse(req.body);
  const passwordHash = await bcrypt.hash(data.newPassword, 12);
  const updated = await Staff.findOneAndUpdate(
    {
      resetHash: hash(data.token),
      resetUntil: { $gt: new Date() },
      active: { $ne: false },
    },
    { $set: { passwordHash }, $inc: { sessionVersion: 1 }, $unset: clearReset },
  );
  if (!updated) fail(400, "Invalid or expired code.");
  res.sendStatus(204);
});

const contact = {
  email: email.optional(),
  phone: text(40).optional(),
  address: text(300).optional(),
};
const supplier = z.strictObject({ name: text(120), ...contact });
r.get("/suppliers", requireStaff, (req, res) =>
  list(req, res, Supplier.find({ archived: false })),
);
r.get("/suppliers/:id", requireStaff, async (req, res) =>
  res.json(found(await Supplier.findOne({ _id: id(req), archived: false }))),
);
r.post("/suppliers", ...admin, async (req, res) =>
  res.status(201).json(await Supplier.create(supplier.parse(req.body))),
);
async function edit(req, res) {
  const data =
    req.method === "DELETE"
      ? { archived: true }
      : nonempty(supplier).parse(req.body);
  res.json(
    found(
      await Supplier.findOneAndUpdate(
        { _id: id(req), archived: false },
        data,
        after,
      ),
    ),
  );
}
r.put("/suppliers/:id", ...admin, edit);
r.delete("/suppliers/:id", ...admin, edit);

const content = z.strictObject({
  hospital: text(120),
  ...contact,
  hours: text(500),
  gallery: z.array(imageUrl).max(12),
  testimonials: z.array(text(400)).max(12),
  emergency: text(40).regex(/^[+0-9 ()-]+$/),
  services: z.array(text(200)).max(100),
  profiles: z
    .array(
      z.strictObject({
        name: text(100),
        title: text(100),
        imageUrl: imageUrl.optional(),
      }),
    )
    .max(100),
  announcements: z.array(text(500)).max(50),
});
r.get("/content", async (req, res) =>
  res.json((await Website.findById("public")) ?? {}),
);
r.put("/content", ...admin, async (req, res) => {
  const data = nonempty(content).parse(req.body);
  res.json(
    await Website.findByIdAndUpdate("public", data, { ...after, upsert: true }),
  );
});
r.get("/audit", ...admin, (req, res) => list(req, res, Audit.find()));
r.get("/dashboard", ...admin, dashboard);
r.get("/inventory/alerts", requireStaff, alerts);
r.get("/inventory/movements", requireStaff, history);
r.post("/inventory/batches/:id/dispose", ...admin, dispose);
export default r;
