import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const staffSchema = new mongoose.Schema(
  {
    name: String,
    canBill: { type: Boolean, default: true },
    canStock: { type: Boolean, default: true },
    canReview: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    resetRequestedAt: Date,
    resetHash: { type: String, select: false },
    resetUntil: Date,
    sessionVersion: { type: Number, default: 0 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, required: true, enum: ["admin", "pharmacist"] },
    initialAdmin: { type: Boolean, immutable: true, select: false },
  },
  { timestamps: true, versionKey: false },
);

// Two simultaneous registrations with different emails must not create two admins.
staffSchema.index(
  { initialAdmin: 1 },
  {
    unique: true,
    partialFilterExpression: { initialAdmin: true },
  },
);

staffSchema.statics.register = async function ({
  email,
  password,
  role,
  initialAdmin,
}) {
  const passwordHash = await bcrypt.hash(password, 12);
  return this.create({ email, passwordHash, role, initialAdmin });
};

staffSchema.methods.profile = function () {
  return {
    id: this.id,
    email: this.email,
    role: this.role,
    ...(this.role === "admin"
      ? {}
      : {
          canStock: this.canStock,
          canBill: this.canBill,
          canReview: this.canReview,
        }),
    ...(this.name ? { name: this.name } : {}),
  };
};

export default mongoose.model("Staff", staffSchema);
