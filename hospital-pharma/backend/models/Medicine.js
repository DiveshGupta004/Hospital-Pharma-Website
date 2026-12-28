import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    archived: { type: Boolean, default: false },
    category: { type: String, default: "General" },
    description: String,
    rack: String,
    shelf: String,
    hsn: String,
    imageUrl: String,
    priceMinor: { type: Number, default: 0 },
    lowStock: { type: Number, default: 10 },
    name: { type: String, required: true },
    strength: { type: String, required: true },
    form: { type: String, required: true },
    manufacturer: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

medicineSchema.index(
  { name: 1, strength: 1, form: 1, manufacturer: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);

export default mongoose.model("Medicine", medicineSchema);
