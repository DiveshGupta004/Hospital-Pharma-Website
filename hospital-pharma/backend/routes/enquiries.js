import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { requireStaff, requireAdmin } from "../middleware/auth.js";
import {
  submitEnquiry,
  listEnquiries,
  updateEnquiry,
} from "../controllers/enquiries.js";

const router = Router();
const limitSubmissions = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many enquiries. Please try again later." },
});

router.post("/", limitSubmissions, submitEnquiry);
router.get("/", requireStaff, requireAdmin, listEnquiries);
router.patch("/:id", requireStaff, requireAdmin, updateEnquiry);

export default router;
