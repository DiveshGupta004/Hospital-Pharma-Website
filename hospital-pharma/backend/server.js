import { flushAudit } from "./models/Operations.js";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";
import Staff from "./models/Staff.js";

dotenv.config({ quiet: true });
const port = Number(process.env.PORT || 5000);
const demo = process.argv.includes("--demo");
const setupRequested = process.argv.includes("--setup-admin");
let temporaryDatabase;
if (
  process.env.NODE_ENV === "production" &&
  (demo || !/^https:\/\//.test(process.env.CLIENT_ORIGIN || ""))
) {
  throw new Error(
    "Production requires HTTPS CLIENT_ORIGIN and a persistent database.",
  );
}

async function disconnect() {
  await flushAudit();
  await mongoose.disconnect();
  await temporaryDatabase?.stop();
}

async function configureAdminSetup(app) {
  if (demo) return "Demo mode uses the temporary admin shown above.";
  const environment = (process.env.NODE_ENV || "").trim().toLowerCase();
  if (environment && environment !== "development") {
    return "Admin setup is disabled by NODE_ENV. Use a local development configuration.";
  }
  if (!setupRequested && process.env.npm_lifecycle_event !== "dev") {
    return "Admin setup is off. For local setup run node server.js --setup-admin";
  }
  const collection = Staff.db.name + "." + Staff.collection.name;
  if (await Staff.exists({ role: "admin" })) {
    return (
      "An admin already exists in " + collection + ". Use POST /api/auth/login."
    );
  }
  app.locals.adminSetup = {
    key: randomBytes(24).toString("hex"),
    expiresAt: Date.now() + 15 * 60 * 1000,
  };
  return (
    "No admin found in " + collection + ". First admin registration is open."
  );
}

try {
  if (demo) {
    const { MongoMemoryReplSet } = await import("mongodb-memory-server-core");
    temporaryDatabase = await MongoMemoryReplSet.create({
      instanceOpts: [{ launchTimeout: 90000 }],
      replSet: { count: 1 },
    });
    await connectDB(temporaryDatabase.getUri("demo"));
    const { createDemoAdmin } = await import("./scripts/demoAdmin.js");
    await createDemoAdmin();
  } else {
    await connectDB(process.env.MONGO_URI);
  }
  const app = createApp(process.env.CLIENT_ORIGIN);
  const setupStatus = await configureAdminSetup(app);
  const server = app.listen(port, "127.0.0.1");
  await once(server, "listening");
  console.log(
    `MongoDB connected. Health check at http://127.0.0.1:${port}/api/health`,
  );
  console.log(setupStatus);
  if (app.locals.adminSetup) {
    console.log(
      "First admin only. Keep this setup key private. It expires in 15 minutes.",
    );
    console.log("X-Setup-Key:", app.locals.adminSetup.key);
  }

  function shutdown() {
    server.close(disconnect);
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
} catch (error) {
  // Connection errors can contain credentials. Keep the URI out of logs.
  if (error.code === "EADDRINUSE" || error.code === "ERR_SOCKET_BAD_PORT") {
    console.error("Check PORT in .env and make sure it is available.");
  } else if (demo) {
    console.error(
      "Could not start the demo. Check dependencies and access to the MongoDB download.",
    );
  } else {
    console.error(
      "Could not start the backend. Check MONGO_URI in .env and MongoDB availability.",
    );
  }
  await disconnect();
  process.exitCode = 1;
}
