import test from "node:test";
import assert from "node:assert/strict";
import { listData, medicineName } from "../src/services/listData.js";
test("Requests and attendance accept empty, populated and paged lists", () => {
  const rows = [{ _id: "request", patient: null }];
  for (const batch of [[], rows]) {
    assert.deepEqual(listData(batch, "care/queue"), batch);
    assert.deepEqual(listData({ items: batch }, "care/queue"), batch);
    assert.deepEqual(listData({ items: batch }, "work/shifts"), batch);
  }
});
test("Invalid responses report which endpoint failed", () => {
  for (const input of [undefined, null, {}, { items: null }, [null]]) {
    assert.throws(() => listData(input, "care/queue"), /care\/queue/);
  }
});
test("Missing and populated medicine references do not break order tables", () => {
  const meds = new Map([
    ["m1", { name: "Demo", strength: "5 mg", form: "Tablet" }],
  ]);
  assert.equal(medicineName(meds, undefined), "Medicine unavailable");
  assert.equal(medicineName(meds, { _id: "m1" }), "Demo 5 mg Tablet");
  assert.equal(medicineName(meds, "removed123456"), "Archived · 123456");
});
