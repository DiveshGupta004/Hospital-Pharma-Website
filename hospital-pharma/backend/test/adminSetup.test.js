import { flushAudit } from "../models/Operations.js";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { connectDB } from "../config/db.js";
import { createApp } from "../app.js";
import Staff from "../models/Staff.js";

const app = createApp();
const key = randomBytes(24).toString("hex");
const first = {
  email: "first@example.test",
  password: randomBytes(16).toString("hex"),
};
const second = { ...first, email: "second@example.test" };
let db, server, baseURL;

before(async () => {
  db = await MongoMemoryServer.create({ instance: { launchTimeout: 90000 } });
  await connectDB(db.getUri("admin_setup_test"));
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseURL = "http://127.0.0.1:" + server.address().port + "/api/auth";
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await flushAudit();
  await mongoose.disconnect();
  await db?.stop();
});

async function register(body, setupKey) {
  const headers = { "Content-Type": "application/json" };
  if (setupKey) headers["X-Setup-Key"] = setupKey;
  return fetch(baseURL + "/register-admin", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

test("closed, expired, missing and wrong keys never create an account", async () => {
  assert.equal((await register(first, key)).status, 403);
  app.locals.adminSetup = { key, expiresAt: Date.now() - 1 };
  assert.equal((await register(first, key)).status, 403);
  app.locals.adminSetup = { key, expiresAt: Date.now() + 60_000 };
  assert.equal((await register(first)).status, 403);
  assert.equal((await register(first, "x".repeat(key.length))).status, 403);
  assert.equal((await register({ ...first, role: "admin" }, key)).status, 400);
  assert.equal(
    (await register({ ...first, password: "short" }, key)).status,
    400,
  );
  assert.equal(await Staff.countDocuments(), 0);
});

test("one registration wins, returns a usable session and closes setup", async () => {
  app.locals.adminSetup = { key, expiresAt: Date.now() + 60_000 };
  const responses = await Promise.all([
    register(first, key),
    register(second, key),
  ]);
  const successful = responses.filter((r) => r.status === 201);
  assert.equal(successful.length, 1);
  assert.ok(responses.some((r) => r.status === 409 || r.status === 403));
  const created = await successful[0].json();
  assert.equal(created.staff.role, "admin");
  assert.deepEqual(Object.keys(created.staff).sort(), ["email", "id", "role"]);
  assert.equal(await Staff.countDocuments({ role: "admin" }), 1);
  assert.equal((await register(second, key)).status, 403);
  const me = await fetch(baseURL + "/me", {
    headers: { Authorization: "Bearer " + created.token },
  });
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), created.staff);

  const login = await fetch(baseURL + "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: created.staff.email,
      password: first.password,
    }),
  });
  assert.equal(login.status, 200);
  const signedIn = await login.json();
  assert.deepEqual(Object.keys(created).sort(), Object.keys(signedIn).sort());
  assert.deepEqual(signedIn.staff, created.staff);
  assert.notEqual(signedIn.token, created.token);
});

test("a still-open setup on another instance cannot add an admin afterwards", async () => {
  app.locals.adminSetup = { key, expiresAt: Date.now() + 60_000 };
  assert.equal(
    (await register({ ...first, email: "third@example.test" }, key)).status,
    409,
  );
  assert.equal(await Staff.countDocuments({ role: "admin" }), 1);
});
