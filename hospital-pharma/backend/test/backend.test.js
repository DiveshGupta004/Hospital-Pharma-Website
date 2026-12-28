import { flushAudit } from "../models/Operations.js";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createApp } from "../app.js";
import { connectDB } from "../config/db.js";
import Staff from "../models/Staff.js";
import Session from "../models/Session.js";
import Batch, { MAX_QUANTITY } from "../models/Batch.js";
import Medicine from "../models/Medicine.js";

let mongo, server, baseURL, admin, pharmacist, medicine;
const password = randomBytes(20).toString("hex");
const adminUser = { email: "admin@example.test", password };
const pharmacistUser = { email: "staff@example.test", password };
const example = {
  name: "Demo-A",
  form: "tablet",
  strength: "10 mg",
  manufacturer: "Test Labs",
};

async function request(method, path, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(baseURL + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    data: response.status === 204 ? null : await response.json(),
  };
}

before(async () => {
  mongo = await MongoMemoryServer.create({
    instance: { launchTimeout: 90000 },
  });
  await connectDB(mongo.getUri("backend_test"));
  server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  baseURL = "http://127.0.0.1:" + server.address().port + "/api";
  const a = await Staff.register({ ...adminUser, role: "admin" });
  const p = await Staff.register({ ...pharmacistUser, role: "pharmacist" });
  admin = (await Session.issue(a._id)).token;
  pharmacist = (await Session.issue(p._id)).token;
  medicine = await Medicine.create(example);
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await flushAudit();
  await mongoose.disconnect();
  await mongo?.stop();
});

test("health checks MongoDB and unknown routes return JSON", async () => {
  assert.deepEqual(await request("GET", "/health"), {
    status: 200,
    data: { ok: true, database: "connected" },
  });
  assert.equal((await request("GET", "/unknown")).status, 404);
});

test("login, profile and logout never return a password or reusable session after logout", async () => {
  const bad = await request("POST", "/auth/login", {
    ...adminUser,
    password: password + "x",
  });
  assert.equal(bad.status, 401);
  const login = await request("POST", "/auth/login", adminUser);
  assert.equal(login.status, 200);
  const { token, staff } = login.data;
  assert.deepEqual(Object.keys(staff).sort(), ["email", "id", "role"]);
  assert.equal(staff.role, "admin");
  assert.equal(await Session.exists({ tokenHash: token }), null);
  assert.deepEqual(
    (await request("GET", "/auth/me", undefined, token)).data,
    staff,
  );
  assert.equal(
    (await request("POST", "/auth/logout", undefined, token)).status,
    204,
  );
  assert.equal(
    (await request("GET", "/auth/me", undefined, token)).status,
    401,
  );
});

test("expired session is denied before MongoDB removes it", async () => {
  const user = await Staff.findOne({ email: pharmacistUser.email });
  const { token } = await Session.issue(user._id);
  const session = await Session.lookup(token);
  await session.updateOne({ expiresAt: new Date(0) });
  assert.equal(
    (await request("GET", "/auth/me", undefined, token)).status,
    401,
  );
});

test("only admins can add pharmacists, and requests cannot assign admin privileges", async () => {
  const fields = { email: "new@example.test", password };
  assert.equal((await request("POST", "/auth/staff", fields)).status, 401);
  assert.equal(
    (await request("POST", "/auth/staff", fields, pharmacist)).status,
    403,
  );
  assert.equal(
    (await request("POST", "/auth/staff", { ...fields, role: "admin" }, admin))
      .status,
    400,
  );
  assert.equal(
    (
      await request(
        "POST",
        "/auth/staff",
        { ...fields, password: "short" },
        admin,
      )
    ).status,
    400,
  );
  const created = await request("POST", "/auth/staff", fields, admin);
  assert.equal(created.status, 201);
  assert.equal(created.data.role, "pharmacist");
  assert.equal(created.data.passwordHash, undefined);
  const login = await request("POST", "/auth/login", fields);
  assert.equal(login.data.staff.role, "pharmacist");
});

test("public catalog allows literal search, while only staff can add unique medicines", async () => {
  const item = { ...example, name: "Example (B)" };
  assert.equal((await request("POST", "/medicines", item)).status, 401);
  assert.equal(
    (await request("POST", "/medicines", { name: "missing details" }, admin))
      .status,
    400,
  );
  assert.equal(
    (await request("POST", "/medicines", item, pharmacist)).status,
    201,
  );
  assert.equal(
    (
      await request(
        "POST",
        "/medicines",
        { ...item, name: "example (b)" },
        admin,
      )
    ).status,
    409,
  );
  const result = await request("GET", "/medicines?q=%28b%29");
  assert.equal(result.data.items.length, 1);
  assert.equal(result.data.items[0].name, item.name);
  assert.equal((await request("GET", "/medicines?limit=500")).status, 400);
});

const inventory = "/inventory/batches";
const batch = (batchNumber) => ({
  medicineId: medicine.id,
  batchNumber,
  quantity: 10,
  expiryDate: "2099-01-01",
});

test("batch creation requires staff, a real medicine, valid dates and positive whole units", async () => {
  const fields = batch("L1");
  assert.equal((await request("GET", inventory)).status, 401);
  assert.equal((await request("POST", inventory, fields)).status, 401);
  for (const invalid of [
    { quantity: -1 },
    { quantity: 1.5 },
    { expiryDate: "2001-01-01" },
    { expiryDate: "2099-02-30" },
    { medicineId: "invalid" },
  ]) {
    assert.equal(
      (await request("POST", inventory, { ...fields, ...invalid }, admin))
        .status,
      400,
    );
  }
  const unknown = {
    ...fields,
    medicineId: new mongoose.Types.ObjectId().toHexString(),
  };
  assert.equal((await request("POST", inventory, unknown, admin)).status, 404);
  const created = await request("POST", inventory, fields, pharmacist);
  assert.equal(created.status, 201);
  assert.equal(created.data.status, "available");
  assert.equal(
    (await request("POST", inventory, batch("l1"), admin)).status,
    409,
  );
});

test("concurrent stock changes cannot overdraw a batch", async () => {
  const added = await request("POST", inventory, batch("L2"), admin);
  const path = inventory + "/" + added.data._id + "/stock";
  const change = (n) => request("PATCH", path, { change: n }, pharmacist);
  assert.equal((await change(0)).status, 400);
  assert.equal((await change(MAX_QUANTITY)).status, 409);
  const results = await Promise.all([change(-8), change(-8)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await change(-2)).data.status, "out-of-stock");
  assert.equal((await change(4)).data.quantity, 4);
});

test("expired batches stay visible to staff and cannot be adjusted", async () => {
  const created = await request("POST", inventory, batch("L3"), admin);
  const id = created.data._id;
  await Batch.updateOne({ _id: id }, { expiryDate: "2000-01-01" });
  const list = await request(
    "GET",
    inventory + "?status=expired&medicineId=" + medicine.id,
    undefined,
    admin,
  );
  assert.equal(list.data.items[0].status, "expired");
  assert.equal(list.data.items[0]._id, id);
  assert.equal(
    (
      await request(
        "PATCH",
        inventory + "/" + id + "/stock",
        { change: -1 },
        admin,
      )
    ).status,
    409,
  );
});

test("visitors submit general enquiries, only admins can read and resolve them", async () => {
  const enquiry = {
    name: "Demo",
    email: "demo@example.test",
    message: "What are your opening hours?",
  };
  assert.equal(
    (await request("POST", "/enquiries", { ...enquiry, status: "resolved" }))
      .status,
    400,
  );
  const sent = await request("POST", "/enquiries", enquiry);
  assert.equal(sent.status, 201);
  assert.equal(sent.data.email, undefined);
  assert.equal((await request("GET", "/enquiries")).status, 401);
  assert.equal(
    (await request("GET", "/enquiries", undefined, pharmacist)).status,
    403,
  );
  const inbox = await request("GET", "/enquiries?status=new", undefined, admin);
  const path = "/enquiries/" + inbox.data.items[0]._id;
  const body = { status: "resolved" };
  assert.equal((await request("PATCH", path, body, pharmacist)).status, 403);
  assert.equal(
    (await request("PATCH", path, body, admin)).data.status,
    "resolved",
  );
  assert.equal(
    (await request("GET", "/enquiries?status=new", undefined, admin)).data.items
      .length,
    0,
  );
});
