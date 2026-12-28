import mongoose from "mongoose";

export const MAX_QUANTITY = 1_000_000;

const batchSchema = new mongoose.Schema(
  {
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier" },
    costMinor: Number,
    reference: String,
    received: Number,
    recalled: Boolean,
    recallReason: String,
    movements: [
      {
        settlement: {
          type: new mongoose.Schema(
            {
              amountMinor: Number,
              order: mongoose.Schema.Types.ObjectId,
              reference: String,
              actor: mongoose.Schema.Types.ObjectId,
              at: Date,
            },
            { _id: false },
          ),
        },
        kind: String,
        reference: String,
        change: Number,
        reason: String,
        actor: mongoose.Schema.Types.ObjectId,
        at: Date,
        sale: mongoose.Schema.Types.ObjectId,
      },
    ],
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      required: true,
    },
    batchNumber: { type: String, required: true },
    // A date on a package has no time of day. Store a validated YYYY-MM-DD string.
    expiryDate: { type: String, required: true },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_QUANTITY,
      validate: Number.isInteger,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Staff",
      required: true,
    },
  },
  { timestamps: true, versionKey: false },
);

batchSchema.index({ medicine: 1, batchNumber: 1 }, { unique: true });
batchSchema.index({ expiryDate: 1, _id: 1 });

export default mongoose.model("Batch", batchSchema);
