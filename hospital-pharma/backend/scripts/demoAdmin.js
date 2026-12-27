import { randomBytes } from "node:crypto";
import Staff from "../models/Staff.js";

export async function createDemoAdmin() {
  const email = "admin@example.test";
  const password = randomBytes(18).toString("hex");
  await Staff.register({ email, password, role: "admin" });

  console.log(
    "Temporary demo only. Stopping the server removes all demo data.",
  );
  console.log("Demo email:", email);
  console.log("Demo password:", password);
}
