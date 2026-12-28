import mongoose from "mongoose";
import dotenv from "dotenv";
import { createReadStream, createWriteStream } from "node:fs";
import { createInterface } from "node:readline";
import { pipeline } from "node:stream/promises";
import { createGzip, createGunzip } from "node:zlib";
import { connectDB } from "../config/db.js";
import "../app.js";
dotenv.config({ quiet: true });
const { EJSON } = mongoose.mongo.BSON;
const restore = process.argv[2] === "restore";
const path = process.argv[3];
const collections = new Map(
  Object.values(mongoose.models)
    .filter((m) => m.modelName !== "Session")
    .map((m) => [m.collection.name, m.collection]),
);
async function* records() {
  yield "HospitalPharma-1\n";
  for (const [name, coll] of collections) {
    for await (const doc of coll.find({})) {
      if (name === mongoose.models.Staff.collection.name) {
        delete doc.resetHash;
        delete doc.resetUntil;
        delete doc.resetRequestedAt;
      }
      delete doc.resetHash;
      delete doc.resetUntil;
      delete doc.sessionHash;
      delete doc.until;
      yield EJSON.stringify({ name, doc }, { relaxed: false }) + "\n";
    }
  }
}
async function load() {
  for (const model of Object.values(mongoose.models)) {
    if (await model.exists({}))
      throw Error("Restore requires an empty database");
  }
  let started = false;
  const stream = createReadStream(path);
  const unzip = createGunzip();
  stream.on("error", (error) => unzip.destroy(error));
  const lines = createInterface({
    input: stream.pipe(unzip),
    crlfDelay: Infinity,
  });
  for await (const line of lines) {
    if (!started) {
      if (line !== "HospitalPharma-1") throw Error("Unknown format");
      started = true;
      continue;
    }
    const { name, doc } = EJSON.parse(line, { relaxed: false });
    await collections.get(name).insertOne(doc);
  }
  if (!started) throw Error("Empty file");
}
try {
  if (!path) throw Error("Provide a file path.");
  const uri = restore ? process.env.RESTORE_URI : process.env.MONGO_URI;
  if (!uri || (restore && uri === process.env.MONGO_URI))
    throw Error("Check database settings");
  await connectDB(uri);
  if (restore) await load();
  else
    await pipeline(
      records(),
      createGzip(),
      createWriteStream(path, { flags: "wx", mode: 0o600 }),
    );
  console.log(restore ? "Restore complete" : "Backup complete");
} catch {
  console.error(
    restore
      ? "Restore failed. Check RESTORE_URI, archive and empty target. Discard any partial restore."
      : "Backup failed. Check MONGO_URI and provide a new file path.",
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
