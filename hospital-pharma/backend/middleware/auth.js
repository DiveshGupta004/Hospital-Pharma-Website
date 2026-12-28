import { cookie } from "./cookies.js";
import Session from "../models/Session.js";

export async function requireStaff(req, res, next) {
  const token =
    cookie(req, "staffSession") ||
    /^Bearer ([a-f0-9]{64})$/i.exec(req.get("Authorization") || "")?.[1];
  const session = token && (await Session.lookup(token));
  if (
    !session?.staff?.active ||
    session.version !== session.staff.sessionVersion
  ) {
    return res
      .status(401)
      .json({ error: "Sign in with a valid staff account." });
  }
  req.session = session;
  req.staff = session.staff;
  next();
}

export function requireAdmin(req, res, next) {
  if (req.staff.role !== "admin") {
    return res.status(403).json({ error: "Admin access required." });
  }
  next();
}
export const permission = (key) => (req, res, next) =>
  req.staff.role === "admin" || req.staff[key] !== false
    ? next()
    : res
        .status(403)
        .json({ error: "This action is disabled for your account." });
