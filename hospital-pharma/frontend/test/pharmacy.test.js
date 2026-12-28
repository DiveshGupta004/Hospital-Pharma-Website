import test from "node:test";
import assert from "node:assert/strict";
import { quote, orders, stats, parse } from "../src/pharmaPlus/core.js";
test("Discount before tax and inclusive tax extraction", () => {
  assert.deepEqual(
    quote(10000, 2, 1000, 500, false),
    [2000, 18000, 900, 18900],
  );
  assert.deepEqual(quote(10500, 1, 0, 500, true), [0, 10000, 500, 10500]);
  assert.throws(() => quote(1, 0, 0, 0, false));
  assert.throws(() => quote(1, 1, 10001, 0, false));
});
test("Returns apply on refund date and currencies stay separate", () => {
  const s = {
    createdAt: "2026-01-02",
    totalMinor: 5000,
    currency: "INR",
    items: [{ name: "A", quantity: 2 }],
    refunds: [{ at: "2026-01-03", amountMinor: 2500 }],
  };
  const now = Date.parse("2026-01-03T10:00Z");
  assert.equal(stats([s], 1, "INR", now).net, -2500);
  assert.equal(stats([s], 7, "INR", now).net, 2500);
  assert.equal(stats([s], 7, "USD", now).count, 0);
});
test("Expired stock and missing batches", () => {
  assert.deepEqual(
    orders(
      [{ _id: "a" }, { _id: "b" }],
      [
        { medicine: "a", quantity: 500, status: "expired" },
        { medicine: "a", quantity: 3, status: "available" },
      ],
      10,
    ),
    [
      ["a", 7],
      ["b", 10],
    ],
  );
});
test("Spreadsheet import rejects duplicates and imprecise amounts", () => {
  const row = "A\t5 mg\tTablet\tLab\tGeneral\t12.35";
  assert.equal(parse(row)[0].priceMinor, 1235);
  assert.throws(() => parse(row + "\n" + row));
  assert.throws(() => parse(row + "2"));
});
