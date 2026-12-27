import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  registerAdmin,
  login,
  logout,
  createPharmacist,
} from "../controllers/auth.js";
import { requireStaff, requireAdmin } from "../middleware/auth.js";

const router = Router();
const limitLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many login attempts. Try again later." },
});

router.post(
  "/register-admin",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: { error: "Too many admin setup attempts. Try again later." },
  }),
  registerAdmin,
);
router.post("/login", limitLogin, login);
router.get("/me", requireStaff, (req, res) => res.json(req.staff.profile()));
router.post("/logout", requireStaff, logout);
router.post("/staff", requireStaff, requireAdmin, createPharmacist);

export default router;
