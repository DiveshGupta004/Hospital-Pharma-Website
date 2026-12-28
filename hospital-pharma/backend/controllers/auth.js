import { remember } from "../middleware/cookies.js";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import Staff from "../models/Staff.js";
import Session from "../models/Session.js";
import { credentials } from "../validation.js";

// Use a real bcrypt comparison even when the email is unknown.
const fallbackHash = await bcrypt.hash("unused-placeholder", 12);

async function signIn(res, user, status) {
  res.locals.actor = user._id;
  const session = await Session.issue(user._id, user.sessionVersion);
  remember(res, "staffSession", session.token);
  res.status(status).json({ ...session, staff: user.profile() });
}

export async function registerAdmin(req, res) {
  const setup = req.app.locals.adminSetup;
  if (!setup) {
    return res.status(403).json({
      error:
        "Admin setup is closed. Check the server terminal or use /api/auth/login.",
    });
  }
  if (setup.expiresAt <= Date.now()) {
    return res.status(403).json({
      error: "Setup key expired. Restart local admin setup for a new key.",
    });
  }
  const provided = Buffer.from(req.get("X-Setup-Key") || "");
  const expected = Buffer.from(setup.key);
  if (
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  ) {
    return res.status(403).json({ error: "A valid X-Setup-Key is required." });
  }
  const fields = credentials.parse(req.body);
  if (await Staff.exists({ role: "admin" })) {
    delete req.app.locals.adminSetup;
    return res
      .status(409)
      .json({ error: "An admin already exists. Use login." });
  }
  const user = await Staff.register({
    ...fields,
    role: "admin",
    initialAdmin: true,
  });
  delete req.app.locals.adminSetup;
  console.log(
    "Admin registered. Setup is now closed. Use POST /api/auth/login.",
  );
  return signIn(res, user, 201);
}

export async function login(req, res) {
  const { email, password } = credentials.parse(req.body);
  const user = await Staff.findOne({ email }).select("+passwordHash");
  const matches = await bcrypt.compare(
    password,
    user?.passwordHash ?? fallbackHash,
  );
  if (!user || !user.active || !matches) {
    return res.status(401).json({ error: "Invalid email or password." });
  }
  return signIn(res, user, 200);
}

export async function createPharmacist(req, res) {
  const fields = credentials.parse(req.body);
  const staff = await Staff.register({ ...fields, role: "pharmacist" });
  res.status(201).json(staff.profile());
}

export async function logout(req, res) {
  await req.session.deleteOne();
  remember(res, "staffSession", "");
  res.sendStatus(204);
}
