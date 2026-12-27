import mongoose from "mongoose";
import { createHash, randomBytes } from "node:crypto";

const sessionSchema = new mongoose.Schema(
  {
    version: { type: Number, default: 0 },
    staff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { versionKey: false },
);

function digest(token) {
  return createHash("sha256").update(token).digest("hex");
}

sessionSchema.statics.issue = async function (staffId, version = 0) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await this.create({
    staff: staffId,
    version,
    tokenHash: digest(token),
    expiresAt,
  });
  return { token, expiresAt };
};

sessionSchema.statics.lookup = function (token) {
  // MongoDB removes expired sessions periodically. Check expiry on every request.
  return this.findOne({
    tokenHash: digest(token),
    expiresAt: { $gt: new Date() },
  }).populate("staff");
};

export default mongoose.model("Session", sessionSchema);
