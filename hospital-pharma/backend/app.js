import pharmacy from "./routes/pharmacy.js";
import accounts from "./routes/accounts.js";
import work from "./routes/work.js";
import care from "./routes/care.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { databaseReady } from "./config/db.js";
import { handleError } from "./middleware/errors.js";
import management from "./routes/management.js";
import sales from "./routes/sales.js";
import { audit } from "./models/Operations.js";
import auth from "./routes/auth.js";
import medicines from "./routes/medicines.js";
import inventory from "./routes/inventory.js";
import enquiries from "./routes/enquiries.js";

export function createApp(clientOrigin = "http://localhost:5173") {
  const app = express();
  if (process.env.TRUST_LOCAL_PROXY === "true")
    app.set("trust proxy", "loopback");
  app.use(helmet());
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json({ limit: "16kb" }));
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  app.get("/", (req, res) => res.send("Hospital Pharma API is running"));
  app.get("/api/health", async (req, res) => {
    const ok = await databaseReady();
    res
      .status(ok ? 200 : 503)
      .json({ ok, database: ok ? "connected" : "unavailable" });
  });

  app.use("/api", audit);
  app.use("/api/pharmacy", pharmacy);
  app.use("/api/accounts", accounts);
  app.use("/api/work", work);
  app.use("/api/care", care);
  app.use("/api/auth", auth);
  app.use("/api/sales", sales);
  app.use("/api", management);
  app.use("/api/medicines", medicines);
  app.use("/api/inventory", inventory);
  app.use("/api/enquiries", enquiries);

  app.use((req, res) => res.status(404).json({ error: "Route not found." }));
  app.use(handleError);
  return app;
}
