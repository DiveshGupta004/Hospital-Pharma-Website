import { test } from "node:test";
import assert from "node:assert/strict";
import { allocate, outstanding } from "../src/services/dispensing.js";
import { allowed } from "../src/services/access.js";
import { ledgers } from "../src/pharmaPlus/books.js";
import { summary } from "../src/pharmaPlus/monthly.js";
test("Quick sale fills the first expiring batch then the next, without mutating held quantities", () => {
  const b = { medicine: "M", quantity: 4, status: "available" };
  const stock = [
    { ...b, _id: "B", expiryDate: "2032-02-01" },
    { ...b, _id: "X", expiryDate: "2020-01-01", status: "expired" },
    { ...b, _id: "A", expiryDate: "2032-01-01" },
  ];
  const cart = { A: 1 };
  assert.deepEqual(allocate(stock, [{ medicine: "M", quantity: 5 }], cart), {
    A: 4,
    B: 2,
  });
  assert.throws(() => allocate(stock, [{ medicine: "M", quantity: 8 }], cart));
  assert.deepEqual(cart, { A: 1 });
});
test("Staff access follows each flag and admin restriction", () => {
  const role = {
    role: "pharmacist",
    canReview: false,
    canBill: false,
    canStock: true,
  };
  assert.equal(allowed(role, "billing"), false);
  assert.equal(allowed(role, "queue"), false);
  assert.equal(allowed(role, "inventory"), true);
  assert.equal(allowed(role, "reports", true), false);
  assert.equal(allowed({ role: "admin" }, "reports", true), true);
});
test("Sales, returns, expenses and cash balances keep paise and dates separate", () => {
  const day = "2026-06-01",
    after = "2026-07-01";
  const sale = {
    createdAt: day,
    currency: "INR",
    interstate: false,
    totalMinor: 10500,
    items: [
      {
        batch: "A",
        taxMinor: 501,
        lineMinor: 10500,
        quantity: 2,
        costMinor: 2000,
      },
    ],
    payments: [{ amountMinor: 2000 }],
    refunds: [{ batch: "A", quantity: 1, amountMinor: 5250, at: after }],
  };
  const data = {
    sales: [sale],
    suppliers: [],
    "work/orders": [],
    "accounts/expenses": [{ day, amountMinor: 1000 }],
    "inventory/batches": [],
    "inventory/movements": [],
    "accounts/register": [],
  };
  assert.equal(outstanding(sale), 3250);
  assert.deepEqual(summary(data, day, day, "INR").months, [["2026-06", 4999]]);
  assert.deepEqual(
    ledgers(data, day, day).GST[1].slice(3),
    [99.99, 2.5, 2.51, 0, 0],
  );
  assert.deepEqual(
    ledgers(data, after, after).GST[1].slice(3),
    [-49.99, -1.25, -1.26, 0, 0],
  );
  sale.interstate = true;
  assert.equal(ledgers(data, day, day).GST[1][6], 5.01);
});
