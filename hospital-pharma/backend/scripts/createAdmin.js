import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mongoose from "mongoose";
import password from "@inquirer/password";
import { connectDB } from "../config/db.js";
import Staff from "../models/Staff.js";
import { credentials, email } from "../validation.js";

dotenv.config({ quiet: true });

async function createAdmin() {
  const address = email.safeParse(process.argv[2]);
  if (!address.success) {
    throw new Error("Usage: npm run create-admin -- admin@example.com");
  }
  const value = await password({
    message: "New admin password (12+ characters, max 72 bytes)",
  });
  const fields = credentials.safeParse({
    email: address.data,
    password: value,
  });
  if (!fields.success)
    throw new Error("Use at least 12 characters and at most 72 UTF-8 bytes.");
  const confirmation = await password({ message: "Confirm password" });
  if (confirmation !== value) throw new Error("Passwords do not match.");

  try {
    await connectDB(process.env.MONGO_URI);
    if (process.argv.includes("--recover")) {
      const passwordHash = await bcrypt.hash(fields.data.password, 12);
      const result = await Staff.updateOne(
        { email: fields.data.email, role: "admin" },
        {
          $set: { passwordHash },
          $inc: { sessionVersion: 1 },
          $unset: { resetHash: 1, resetUntil: 1, resetRequestedAt: 1 },
        },
      );
      if (!result.matchedCount) throw new Error("Unknown admin");
      console.log("Password changed. Previous sessions revoked.");
      return;
    }
    await Staff.register({ ...fields.data, role: "admin" });
    console.log("Admin created. Sign in with POST /api/auth/login.");
  } catch (error) {
    if (error.message === "Unknown admin") throw error;
    if (error.code === 11000)
      throw new Error("That email is already registered.");
    throw new Error(
      "Could not create an admin. Check MONGO_URI and your database access.",
    );
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
