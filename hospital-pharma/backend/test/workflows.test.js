import { flushAudit } from "../models/Operations.js";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import { createApp } from "../app.js";
import { connectDB } from "../config/db.js";
import Staff from "../models/Staff.js";
import Session from "../models/Session.js";
import Batch from "../models/Batch.js";
import { day } from "../controllers/reports.js";
let db, server, token;
before(async () => {
  db = await MongoMemoryReplSet.create({
    instanceOpts: [{ launchTimeout: 90000 }],
    replSet: { count: 1 },
  });
  await connectDB(db.getUri("workflow"));
  server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");
  const admin = await Staff.register({
    email: "admin@example.test",
    password: randomBytes(16).toString("hex"),
    role: "admin",
  });
  token = (await Session.issue(admin.id)).token;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await flushAudit();
  await mongoose.disconnect();
  await db?.stop();
});
async function call(method, path, body, status = 200, key = token) {
  const response = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/" + path,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify(body),
    },
  );
  if (response.headers.get("content-type")?.includes("pdf")) {
    assert.equal(response.status, 200);
    return Buffer.from(await response.arrayBuffer());
  }
  const data = response.status === 204 ? null : await response.json();
  assert.equal(response.status, status, path + " " + (data?.error ?? ""));
  return data;
}
test("roles, revocation, reset code replay prevention and password changes", async () => {
  const email = "pharm@example.test",
    password = randomBytes(14).toString("hex");
  const staff = await call("POST", "auth/staff", { email, password }, 201);
  const login = async (pw) =>
    (await call("POST", "auth/login", { email, password: pw })).token;
  const first = await login(password);
  const path = "staff/" + staff.id;
  await call("GET", "dashboard", undefined, 403, first);
  await call("PATCH", path, {
    canStock: false,
    canReview: false,
    canBill: false,
  });
  for (const route of [
    "sales",
    "medicines",
    "inventory/batches",
    "inventory/purchases",
  ])
    await call("POST", route, {}, 403, first);
  await call("GET", "care/queue", undefined, 403, first);
  await call("GET", "work/orders", undefined, 403, first);
  await call("PATCH", path, { name: "Demo staff", active: false });
  await call("GET", "auth/me", undefined, 401, first);
  await call("PATCH", path, { active: true });
  await call("GET", "auth/me", undefined, 401, first);
  await call("POST", "auth/forgot-password", { email }, 202, "");
  assert.ok((await call("GET", "staff")).items.some((x) => x.resetRequestedAt));
  const reset = await call("POST", path + "/reset-code");
  const data = { token: reset.token, newPassword: password + "X" };
  await call("POST", "auth/reset-password", data, 204, "");
  await call("POST", "auth/reset-password", data, 400, "");
  const next = await login(data.newPassword);
  await call(
    "POST",
    "auth/change-password",
    { currentPassword: data.newPassword, newPassword: password + "Y" },
    204,
    next,
  );
  await call("GET", "auth/me", undefined, 401, next);
  assert.ok(await login(password + "Y"));
});
test("catalog, orders, atomic checkout, PDF, refund, dashboard and audit", async () => {
  await call("PUT", "content", {
    hospital: "Test Hospital",
    services: ["Pharmacy"],
    profiles: [{ name: "Demo", title: "Pharmacist" }],
    hours: "Weekdays",
  });
  assert.equal(
    (await call("GET", "content", undefined, 200, "")).hospital,
    "Test Hospital",
  );
  const med = await call(
    "POST",
    "medicines",
    {
      name: "Test product",
      manufacturer: "Example",
      form: "Tablet",
      strength: "10 mg",
      category: "General",
      priceMinor: 250,
    },
    201,
  );
  const product = "medicines/" + med._id;
  await call("PUT", product, {
    priceMinor: 300,
    description: "Sample",
    imageUrl: "https://example.org/test.png",
  });
  assert.equal((await call("GET", product)).priceMinor, 300);
  assert.equal(
    (await call("GET", "medicines?category=General&minPrice=300")).items.length,
    1,
  );
  assert.deepEqual(await call("GET", "medicines/categories"), ["General"]);
  const supplier = await call("POST", "suppliers", { name: "Example" }, 201);
  const vendor = "suppliers/" + supplier._id;
  await call("PUT", vendor, { phone: "000000" });
  assert.equal((await call("GET", vendor)).phone, "000000");
  const batch = await call(
    "POST",
    "inventory/purchases",
    {
      supplierId: supplier._id,
      medicineId: med._id,
      reference: "P1",
      batchNumber: "B1",
      quantity: 10,
      expiryDate: day(5),
      costMinor: 150,
    },
    201,
  );
  assert.equal(
    (await call("GET", "inventory/purchases")).items[0].received,
    10,
  );
  const line = { batchId: batch._id, quantity: 3 };
  const bill = { reference: "S1", items: [line] };
  await call(
    "POST",
    "sales",
    { ...bill, items: [line, { batchId: med._id, quantity: 1 }] },
    409,
  );
  assert.equal((await Batch.findById(batch._id)).quantity, 10);
  const sale = await call("POST", "sales", bill, 201);
  assert.equal(sale.totalMinor, 900);
  await call("POST", "sales", bill, 409);
  const path = "sales/" + sale._id;
  const refund = { ...line, quantity: 1, reason: "Damaged", reference: "R1" };
  await call("POST", path + "/returns", refund);
  await call("POST", path + "/returns", refund, 409);
  await call(
    "POST",
    path + "/returns",
    { ...refund, reference: "R2", quantity: 3 },
    409,
  );
  assert.equal(
    (await call("GET", "sales/revenue?period=month")).items[0].netMinor,
    600,
  );
  const pdf = await call("GET", path + "/invoice");
  assert.equal(pdf.toString("ascii", 0, 4), "%PDF");
  if (process.env.TEST_PDF_PATH)
    await (
      await import("node:fs/promises")
    ).writeFile(process.env.TEST_PDF_PATH, pdf);
  const dashboard = await call("GET", "dashboard");
  assert.equal(dashboard.available, 7);
  assert.equal(dashboard.valueMinor, 1050);
  assert.equal(dashboard.expiringBatches, 1);
  assert.equal(
    (await call("GET", "inventory/movements?batchId=" + batch._id)).items
      .length,
    2,
  );
  const dispose = "inventory/batches/" + batch._id + "/dispose";
  await call("POST", dispose, { reason: "Expired" }, 404);
  await Batch.updateOne({ _id: batch._id }, { expiryDate: day(-1) });
  assert.equal((await call("GET", "inventory/alerts")).expired.length, 1);
  await call("POST", dispose, { reason: "Expired" });
  assert.equal((await Batch.findById(batch._id)).quantity, 0);
  await call("DELETE", product);
  await call("GET", product, undefined, 404);
  await call("DELETE", vendor);
  assert.equal((await call("GET", "suppliers")).items.length, 0);
  assert.ok((await call("GET", "audit")).items.length);
});

test("backup restores to a separate empty database without login sessions", async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const { mkdtemp, unlink, rmdir } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const dir = await mkdtemp(join(tmpdir(), "hospital-backup-"));
  const file = join(dir, "backup.gz");
  const target = db.getUri("restored");
  const exec = (mode) =>
    promisify(execFile)(process.execPath, ["scripts/database.js", mode, file], {
      env: {
        ...process.env,
        MONGO_URI: db.getUri("workflow"),
        RESTORE_URI: target,
      },
    });
  await flushAudit();
  await exec("backup");
  await exec("restore");
  const restore = await mongoose.createConnection(target).asPromise();
  try {
    assert.ok(await restore.db.collection("staffs").countDocuments());
    assert.equal(await restore.db.collection("sessions").countDocuments(), 0);
    const restored = await restore.db.collection("sales").findOne();
    assert.equal(restored.totalMinor, 900);
    assert.equal(restored.refunds[0].amountMinor, 300);
  } finally {
    await restore.close();
    await unlink(file);
    await rmdir(dir);
  }
});

test("patient boundaries, receipts, shifts, tax, settlement and proportional refunds", async () => {
  const sharp = (await import("sharp")).default;
  const url = "http://127.0.0.1:" + server.address().port + "/api/care/";
  async function register(name) {
    const r = await fetch(url + "register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        email: name + "@example.test",
        password: randomBytes(14).toString("hex"),
      }),
    });
    assert.equal(r.status, 200);
    return {
      cookie: r.headers.get("set-cookie").split(";")[0],
      id: (await r.json()).id,
    };
  }
  const a = await register("alex"),
    b = await register("anna");
  const get = (who, path, opts = {}) =>
    fetch(url + path, {
      ...opts,
      headers: {
        Authorization: "Bearer cookie",
        Cookie: who.cookie,
        ...opts.headers,
      },
    });
  const img = await sharp({
    create: { width: 4, height: 4, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  const rx = await get(a, "prescriptions", {
    method: "POST",
    headers: { "Content-Type": "image/png" },
    body: img,
  });
  assert.equal(rx.status, 201);
  const { id } = await rx.json();
  assert.equal((await get(b, "prescriptions/" + id)).status, 404);
  assert.equal((await get(a, "prescriptions/" + id)).status, 200);
  await call("PATCH", "care/queue/" + id, { status: "Approved" });
  await call("POST", "work/shifts", { start: true });
  await call("POST", "work/shifts", { start: true }, 409);
  await call("POST", "work/shifts", { start: false });
  const supplier = (await call("POST", "suppliers", { name: "Depot" }, 201))
    ._id;
  const medicine = (
    await call(
      "POST",
      "medicines",
      {
        name: "Demo",
        strength: "10 mg",
        form: "Tablet",
        manufacturer: "Labs",
        priceMinor: 101,
      },
      201,
    )
  )._id;
  const order = await call(
    "POST",
    "work/orders",
    { supplier, medicine, quantity: 10, costMinor: 40, reference: "Q1" },
    201,
  );
  const path = "work/orders/" + order._id;
  const receipt = { batchNumber: "QX", expiryDate: day(15) };
  await call("POST", path + "/receive", receipt);
  await call("POST", path + "/receive", receipt, 404);
  await call("POST", path + "/pay", { amount: 400, reference: "PX" });
  await call("POST", path + "/pay", { amount: 1, reference: "PY" }, 409);
  const batch = await Batch.findOne({ batchNumber: "QX" });
  const bill = {
    reference: "QX",
    items: [{ batchId: batch.id, quantity: 3, gstBps: 500 }],
    patient: a.id,
    discountBps: 1000,
    inclusive: false,
  };
  await call("POST", "sales", { ...bill, expectedMinor: 100 }, 409);
  assert.equal((await Batch.findById(batch.id)).quantity, 10);
  const sale = await call("POST", "sales", bill, 201);
  assert.equal(sale.totalMinor, 287);
  assert.equal((await get(a, "invoice/" + sale._id)).status, 200);
  assert.equal((await get(b, "invoice/" + sale._id)).status, 404);
  assert.equal(
    (await get(b, "refill/" + sale._id, { method: "POST" })).status,
    404,
  );
  assert.equal(
    (await get(a, "refill/" + sale._id, { method: "POST" })).status,
    201,
  );
  const route = "sales/" + sale._id;
  await call("POST", route + "/payments", {
    method: "Cash",
    reference: "cash1",
  });
  await call(
    "POST",
    route + "/payments",
    { method: "Cash", reference: "cash2" },
    409,
  );
  for (let i = 0; i < 3; i++)
    await call("POST", route + "/returns", {
      quantity: 1,
      batchId: batch.id,
      reason: "damaged",
      reference: "R" + i,
    });
  const result = await call("POST", route + "/payments", {
    method: "Cash",
    reference: "cash3",
  });
  assert.equal(result.payments[1].amountMinor, -287);
  await call("POST", "care/recovery", { email: "alex@example.test" }, 202);
  const recovery = (await call("GET", "care/queue")).find(
    (r) => r.kind === "Account recovery",
  );
  const { code } = await call("POST", "care/recovery/" + recovery._id, {});
  const reset = { token: code, password: randomBytes(16).toString("hex") };
  await call("POST", "care/reset", reset);
  await call("POST", "care/reset", reset, 400);
  assert.equal((await get(a, "me")).status, 401);
  assert.equal((await Batch.findById(batch.id)).quantity, 7);
  const replacement = {
    reference: "exchange1",
    items: [{ batchId: batch.id, quantity: 1 }],
    patient: a.id,
    exchange: { sale: sale._id, refund: "R0" },
    split: [
      { method: "Cash", amountMinor: 50 },
      { method: "UPI", amountMinor: 51 },
    ],
  };
  await call("POST", "sales", { ...replacement, paidBy: "Cash" }, 400);
  const next = await call("POST", "sales", replacement, 201);
  assert.equal(next.currency, "INR");
  assert.equal(next.exchangeFor, "QX");
  assert.equal(next.payments.length, 2);
  await call("POST", "sales", { ...replacement, reference: "exchange2" }, 409);
  assert.equal((await Batch.findById(batch.id)).quantity, 6);
  const ready = "care/queue/" + id + "/ready";
  await call("POST", ready, { lines: [{ medicine, quantity: 1 }] });
  await call("POST", ready, { lines: [{ medicine, quantity: 1 }] }, 404);
  const rxBill = {
    patient: a.id,
    requestId: id,
    reference: "RX01",
    interstate: true,
    items: [{ batchId: batch.id, quantity: 1, gstBps: 500 }],
  };
  await call(
    "POST",
    "sales",
    { ...rxBill, items: [{ batchId: batch.id, quantity: 2 }] },
    409,
  );
  const dispensed = await call("POST", "sales", rxBill, 201);
  await call("POST", "sales", { ...rxBill, reference: "RX02" }, 409);
  assert.equal(
    (await call("GET", "care/queue")).find((r) => r._id === id).status,
    "Dispensed",
  );
  const drawer = await call("POST", "accounts/register", { opening: 200 }, 201);
  const paymentPath = "sales/" + dispensed._id + "/payments";
  await call("POST", paymentPath, {
    amountMinor: 41,
    method: "Cash",
    reference: "A",
  });
  await call(
    "POST",
    paymentPath,
    { amountMinor: 61, method: "Cash", reference: "B" },
    400,
  );
  assert.equal(
    (
      await call("POST", "accounts/register/" + drawer._id + "/close", {
        counted: 241,
      })
    ).expected,
    241,
  );
  const ret = "inventory/batches/" + batch.id + "/return",
    payload = { quantity: 1, reason: "Damaged", reference: "RET1" };
  await call("POST", ret, payload);
  await call("POST", ret, payload, 409);
  assert.equal((await Batch.findById(batch.id)).quantity, 4);
  await call(
    "POST",
    "accounts/expenses",
    {
      day: day(),
      amountMinor: 2000,
      category: "Rent",
      note: "Demo",
      reference: crypto.randomUUID(),
    },
    201,
  );
  assert.equal(
    (await call("GET", "accounts/expenses")).items[0].amountMinor,
    2000,
  );
});
