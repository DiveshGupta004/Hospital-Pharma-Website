export function summary(data, from, to, code) {
  const inside = (d) => d?.slice(0, 10) >= from && d.slice(0, 10) <= to;
  const months = new Map();
  function add(d, amount) {
    if (!inside(d)) return;
    const key = d.slice(0, 7),
      current = months.get(key);
    months.set(
      key,
      current === null || amount === null ? null : (current || 0) + amount,
    );
  }
  for (const s of data.sales) {
    if (s.currency !== code) continue;
    add(s.createdAt, s.totalMinor);
    for (const i of s.items) {
      add(
        s.createdAt,
        i.costMinor == null
          ? null
          : -i.quantity * i.costMinor - (i.taxMinor || 0),
      );
      let count = 0;
      const tax = (q) => Math.round(((i.taxMinor || 0) * q) / i.quantity);
      for (const r of s.refunds.filter((r) => r.batch === i.batch)) {
        add(r.at, -r.amountMinor + tax(count + r.quantity) - tax(count));
        count += r.quantity;
      }
    }
  }
  if (code === "INR")
    for (const x of data["inventory/movements"]) {
      if (x.movement.kind !== "disposal") continue;
      const b = data["inventory/batches"].find(
        (b) => b.batchNumber === x.batchNumber && b.medicine === x.medicine,
      );
      add(
        x.movement.at,
        b?.costMinor == null ? null : x.movement.change * b.costMinor,
      );
    }
  if (code === "INR")
    for (const e of data["accounts/expenses"] || []) add(e.day, -e.amountMinor);
  const suppliers = data.suppliers
    .map((s) => {
      const orders = data["work/orders"].filter(
        (o) => o.supplier === s._id && inside(o.createdAt),
      );
      return [
        s.name,
        orders.length,
        orders.filter((o) => o.status === "Received").length,
        orders.reduce((n, o) => n + o.costMinor * o.quantity, 0) / 100,
      ];
    })
    .filter((row) => row[1]);
  return { months: [...months].sort(), suppliers };
}
