import { Router, raw } from "express";
import { rateLimit } from "express-rate-limit";
import sharp from "sharp";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { Website } from "../models/Operations.js";
import { Picture, Patient, Request, Photo } from "../models/Care.js";
import Medicine from "../models/Medicine.js";
import { found, fail, Sale } from "../models/Operations.js";
import { invoice } from "./sales.js";
import { credentials, text, objectId } from "../validation.js";
import { cookie, remember } from "../middleware/cookies.js";
import { requireStaff, permission, requireAdmin } from "../middleware/auth.js";
const r = Router(),
  id = (req) => objectId.parse(req.params.id);
const hash = (t) => createHash("sha256").update(t).digest("hex");
const limit = rateLimit({ windowMs: 900000, limit: 30 });
const profile = (p) => ({
  id: p.id,
  name: p.name,
  email: p.email,
  phone: p.phone,
});
async function issue(res, p) {
  const token = randomBytes(32).toString("hex");
  p.sessionHash = hash(token);
  p.until = new Date(Date.now() + 28800000);
  await p.save();
  remember(res, "patientSession", token);
  res.json(profile(p));
}
r.post("/register", limit, async (req, res) => {
  const { email, password, name } = credentials
    .extend({ name: text(80) })
    .parse(req.body);
  await issue(
    res,
    new Patient({ email, name, passwordHash: await bcrypt.hash(password, 12) }),
  );
});
const fallback = await bcrypt.hash("placeholder", 12);
r.post("/login", limit, async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const p = await Patient.findOne({ email }).select("+passwordHash");
  if (!(await bcrypt.compare(password, p?.passwordHash || fallback)) || !p)
    fail(401, "Invalid login.");
  await issue(res, p);
});
r.post("/recovery", limit, async (req, res) => {
  const { email } = credentials.pick({ email: true }).parse(req.body);
  const patient = await Patient.findOne({ email });
  if (
    patient &&
    !(await Request.exists({
      patient: patient.id,
      kind: "Account recovery",
      status: "Pending",
    }))
  )
    await Request.create({ patient: patient.id, kind: "Account recovery" });
  res.status(202).json({ ok: true });
});
r.post("/reset", limit, async (req, res) => {
  const { token, password } = z
    .strictObject({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      password: credentials.shape.password,
    })
    .parse(req.body);
  const passwordHash = await bcrypt.hash(password, 12);
  if (
    !(await Patient.findOneAndUpdate(
      { resetHash: hash(token), resetUntil: { $gt: new Date() } },
      {
        $set: { passwordHash },
        $unset: { resetHash: 1, resetUntil: 1, sessionHash: 1, until: 1 },
      },
    ))
  )
    fail(400, "Invalid or expired reset code.");
  res.json({ ok: true });
});
r.post("/recovery/:id", requireStaff, requireAdmin, limit, async (req, res) => {
  const code = randomBytes(32).toString("hex");
  const request = found(
    await Request.findOneAndUpdate(
      { _id: id(req), kind: "Account recovery", status: "Pending" },
      { status: "Code issued", reviewer: req.staff.id },
    ),
  );
  found(
    await Patient.findByIdAndUpdate(request.patient, {
      resetHash: hash(code),
      resetUntil: new Date(Date.now() + 900000),
    }),
  );
  res.json({ code });
});
const imageBody = raw({
  limit: "4mb",
  type: ["image/jpeg", "image/png", "image/webp"],
});
async function image(req) {
  if (!Buffer.isBuffer(req.body)) fail(400, "Use a JPG, PNG or WebP file.");
  try {
    const file = sharp(req.body, { limitInputPixels: 20000000 });
    if (!["png", "jpeg", "webp"].includes((await file.metadata()).format))
      throw Error();
    return await file
      .rotate()
      .resize({
        width: 2000,
        height: 2000,
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 88 })
      .toBuffer();
  } catch {
    fail(
      400,
      "Image could not be read. Use JPG, PNG or WebP below 20 megapixels.",
    );
  }
}
r.post(
  "/photo/:id",
  requireStaff,
  permission("canStock"),
  imageBody,
  async (req, res) => {
    const med = found(await Medicine.findById(id(req)));
    await Photo.findOneAndUpdate(
      { medicine: med._id },
      { image: await image(req) },
      { upsert: true },
    );
    med.imageUrl = "/api/care/photo/" + med.id;
    await med.save();
    res.json({ ok: true });
  },
);
r.get("/photo/:id", async (req, res) => {
  found(await Medicine.exists({ _id: id(req), archived: { $ne: true } }));
  res
    .type("jpeg")
    .send(found(await Photo.findOne({ medicine: id(req) })).image);
});
function picture(path, owner, auth) {
  r.get(path, ...auth, async (req, res) => {
    const pic = await Picture.findOne({ owner: owner(req) });
    if (!pic) return res.sendStatus(204);
    res.type("jpeg").send(pic.image);
  });
  r.post(path, ...auth, imageBody, async (req, res) => {
    const file = await image(req);
    await Picture.updateOne(
      { owner: owner(req) },
      {
        image: await sharp(file)
          .resize(240, 240, { fit: "contain", background: "white" })
          .jpeg()
          .toBuffer(),
      },
      { upsert: true },
    );
    res.json({ ok: true });
  });
}
picture("/staff-avatar", (req) => "staff-" + req.staff.id, [requireStaff]);
r.post("/logo", requireStaff, requireAdmin, imageBody, async (req, res) => {
  const file = await image(req);
  await Picture.updateOne(
    { owner: "logo" },
    {
      image: await sharp(file)
        .resize(240, 240, { fit: "contain", background: "white" })
        .jpeg()
        .toBuffer(),
    },
    { upsert: true },
  );
  res.json(
    await Website.findByIdAndUpdate(
      "public",
      { logoUrl: "/api/care/logo?v=" + Date.now() },
      { upsert: true, returnDocument: "after" },
    ),
  );
});
r.get("/logo", async (req, res) =>
  res.type("jpeg").send(found(await Picture.findOne({ owner: "logo" })).image),
);
const staff = [requireStaff, permission("canReview")];
r.get("/queue", ...staff, async (req, res) =>
  res.json(
    await Request.find(
      req.staff.role === "admin" ? {} : { kind: { $ne: "Account recovery" } },
    )
      .sort({ status: -1, _id: -1 })
      .populate("patient", "name"),
  ),
);
r.get("/queue/:id", ...staff, async (req, res) =>
  res
    .type("jpeg")
    .send(
      found(
        await Request.findOne({ _id: id(req), kind: "Prescription" }).select(
          "+image",
        ),
      ).image,
    ),
);
r.post("/queue/:id/ready", ...staff, async (req, res) => {
  const { lines } = z
    .strictObject({
      lines: z
        .array(
          z.strictObject({
            medicine: objectId,
            quantity: z.int().min(1).max(1000000),
          }),
        )
        .min(1)
        .max(20),
    })
    .parse(req.body);
  if (
    (await Medicine.countDocuments({
      _id: { $in: lines.map((i) => i.medicine) },
      archived: { $ne: true },
      priceMinor: { $gt: 0 },
    })) !== lines.length
  )
    fail(400, "Choose distinct active priced medicines.");
  res.json(
    found(
      await Request.findOneAndUpdate(
        {
          _id: id(req),
          kind: { $in: ["Refill", "Prescription"] },
          status: "Approved",
        },
        { status: "Ready for pickup", readyAt: new Date(), lines },
        { returnDocument: "after" },
      ),
    ),
  );
});
function cancel(patient) {
  return async (req, res) => {
    const { reason } = z.strictObject({ reason: text(180) }).parse(req.body);
    const filter = {
      _id: id(req),
      kind: { $in: ["Prescription", "Refill"] },
      status: { $in: ["Pending", "Approved", "Ready for pickup"] },
    };
    if (patient) filter.patient = req.patient.id;
    const request = await Request.findOneAndUpdate(
      filter,
      {
        status: "Cancelled",
        reason,
        cancelledAt: new Date(),
        cancelledById: patient ? req.patient.id : req.staff.id,
        cancelledBy: patient ? "Patient" : "Pharmacy",
      },
      { returnDocument: "after" },
    );
    if (!request) fail(409, "Request unavailable or already closed.");
    res.json({ ok: true });
  };
}
r.post("/queue/:id/cancel", ...staff, cancel(false));
r.patch("/queue/:id", ...staff, async (req, res) => {
  const { status, reason } = z
    .strictObject({
      status: z.enum(["Approved", "Declined"]),
      reason: text(400).optional(),
    })
    .refine(
      (d) => d.status !== "Declined" || !!d.reason,
      "Give a reason for declining.",
    )
    .parse(req.body);
  res.json(
    found(
      await Request.findOneAndUpdate(
        { _id: id(req), kind: { $ne: "Account recovery" }, status: "Pending" },
        { status, reason, reviewedAt: new Date(), reviewer: req.staff.id },
        { returnDocument: "after" },
      ),
    ),
  );
});
r.use(async (req, res, next) => {
  const t = cookie(req, "patientSession");
  const patient =
    t &&
    (await Patient.findOne({
      sessionHash: hash(t),
      until: { $gt: new Date() },
    }));
  if (!patient) fail(401, "Sign in to your patient account.");
  req.patient = patient;
  next();
});
r.post("/requests/:id/cancel", cancel(true));
picture("/avatar", (req) => "patient-" + req.patient.id, []);
r.patch("/reminders/:id", async (req, res) => {
  const { date } = z
    .strictObject({ date: z.iso.date().nullable() })
    .parse(req.body);
  found(
    await Sale.findOneAndUpdate(
      { _id: id(req), patient: req.patient.id },
      { reminderDate: date },
    ),
  );
  res.json({ ok: true });
});
r.get("/me", async (req, res) => {
  const patient = req.patient.id;
  res.json({
    profile: profile(req.patient),
    requests: await Request.find({ patient })
      .select("-cancelledById")
      .sort({ _id: -1 }),
    sales: await Sale.find({ patient })
      .select(
        "reference invoiceNumber reminderDate createdAt payments.amountMinor items.name items.quantity items.returned totalMinor currency refunds.amountMinor",
      )
      .sort({ _id: -1 }),
  });
});
r.post("/logout", async (req, res) => {
  await Patient.updateOne(
    { _id: req.patient.id },
    { $unset: { sessionHash: 1, until: 1 } },
  );
  remember(res, "patientSession", "");
  res.sendStatus(204);
});
r.patch("/profile", async (req, res) => {
  Object.assign(
    req.patient,
    z
      .strictObject({
        name: text(80),
        phone: z.string().regex(/^[+0-9 ()-]{0,24}$/),
      })
      .parse(req.body),
  );
  await req.patient.save();
  res.json(profile(req.patient));
});
r.post("/prescriptions", limit, imageBody, async (req, res) => {
  const p = await Request.create({
    patient: req.patient.id,
    kind: "Prescription",
    image: await image(req),
  });
  res.status(201).json({ id: p.id });
});
r.get("/prescriptions/:id", async (req, res) =>
  res.type("jpeg").send(
    found(
      await Request.findOne({
        _id: id(req),
        patient: req.patient.id,
        kind: "Prescription",
      }).select("+image"),
    ).image,
  ),
);
r.get("/invoice/:id", async (req, res) =>
  invoice(
    found(await Sale.findOne({ _id: id(req), patient: req.patient.id })),
    res,
  ),
);
r.post("/refill/:id", limit, async (req, res) => {
  const sale = found(
    await Sale.findOne({ _id: id(req), patient: req.patient.id }),
  );
  const patient = req.patient.id;
  if (
    await Request.exists({
      patient,
      sale: sale.id,
      status: { $in: ["Pending", "Approved", "Ready for pickup"] },
    })
  )
    fail(409, "This refill is awaiting review.");
  const request = await Request.create({
    patient,
    kind: "Refill",
    sale: sale.id,
    note: sale.items.map((i) => i.name + " × " + i.quantity).join(", "),
  });
  res.status(201).json(request);
});
export default r;
