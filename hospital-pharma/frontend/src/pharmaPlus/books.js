import { outstanding } from "../services/dispensing.js";
export function ledgers(data, from, to) {
  const inside = (d) => d?.slice(0, 10) >= from && d.slice(0, 10) <= to;
  const sheets = {
    Expenses: [["UTC date", "Category", "Note", "Amount INR"]],
    Outstanding: [["Invoice date", "Customer ID", "Invoice", "Due INR"]],
    Suppliers: [["Date", "Supplier", "Reference", "Entry", "Value INR"]],
    GST: [
      [
        "UTC date",
        "Invoice",
        "HSN",
        "Taxable INR",
        "CGST",
        "SGST",
        "IGST",
        "Unclassified GST",
      ],
    ],
    Disposal: [["Date", "Medicine", "Batch", "Units", "Loss INR"]],
    Registers: [
      [
        "Closed UTC",
        "Operator",
        "Opening INR",
        "Expected",
        "Counted",
        "Difference",
      ],
    ],
  };
  for (const e of data["accounts/expenses"])
    if (inside(e.day))
      sheets.Expenses.push([e.day, e.category, e.note, e.amountMinor / 100]);
  for (const r of data["accounts/register"])
    if (inside(r.end))
      sheets.Registers.push([
        r.end,
        r.actor,
        r.opening / 100,
        r.expected / 100,
        r.counted / 100,
        (r.counted - r.expected) / 100,
      ]);
  const vendor = (id) => data.suppliers.find((s) => s._id === id)?.name || id;
  for (const o of data["work/orders"]) {
    if (inside(o.createdAt))
      sheets.Suppliers.push([
        o.createdAt.slice(0, 10),
        vendor(o.supplier),
        o.reference,
        "Order",
        (o.costMinor * o.quantity) / 100,
      ]);
    for (const p of o.payments || [])
      if (inside(p.at))
        sheets.Suppliers.push([
          p.at.slice(0, 10),
          vendor(o.supplier),
          o.reference + " / " + p.reference,
          p.credit ? "Credit applied" : "Payment",
          p.amount / 100,
        ]);
  }
  for (const b of data["inventory/batches"])
    if (
      b.supplier &&
      inside(b.createdAt) &&
      !data["work/orders"].some(
        (o) =>
          o.reference === b.reference &&
          o.supplier === b.supplier &&
          o.medicine === b.medicine,
      )
    )
      sheets.Suppliers.push([
        b.createdAt.slice(0, 10),
        vendor(b.supplier),
        b.reference || b.batchNumber,
        "Direct purchase",
        b.costMinor == null ? "Unknown" : (b.costMinor * b.received) / 100,
      ]);
  for (const x of data["inventory/movements"]) {
    const m = x.movement;
    if (m.settlement && !m.settlement.order && inside(m.settlement.at)) {
      const b = data["inventory/batches"].find((b) => b._id === x.batchId);
      sheets.Suppliers.push([
        m.settlement.at.slice(0, 10),
        vendor(b?.supplier),
        m.settlement.reference,
        "Supplier refund",
        m.settlement.amountMinor / 100,
      ]);
    }
    if (!inside(m.at) || !["disposal", "supplier return"].includes(m.kind))
      continue;
    const b = data["inventory/batches"].find(
      (b) => b.medicine === x.medicine && b.batchNumber === x.batchNumber,
    );
    const value =
      b?.costMinor == null ? "Unknown" : (-m.change * b.costMinor) / 100;
    if (m.kind === "disposal")
      sheets.Disposal.push([
        m.at.slice(0, 10),
        data.drug(x.medicine),
        x.batchNumber,
        -m.change,
        value,
      ]);
    else
      sheets.Suppliers.push([
        m.at.slice(0, 10),
        vendor(b?.supplier),
        m.reference,
        "Return at cost",
        value,
      ]);
  }
  for (const sale of data.sales) {
    if (sale.currency !== "INR") continue;
    if (inside(sale.createdAt) && outstanding(sale) !== 0)
      sheets.Outstanding.push([
        sale.createdAt.slice(0, 10),
        sale.patient || "Walk-in",
        sale.invoiceNumber || sale.reference,
        outstanding(sale) / 100,
      ]);
    for (const i of sale.items) {
      const tax = i.taxMinor || 0;
      const split = (t) =>
        sale.interstate == null
          ? [0, 0, 0, t]
          : sale.interstate
            ? [0, 0, t, 0]
            : [Math.floor(t / 2), Math.ceil(t / 2), 0, 0];
      function row(d, total, start, end) {
        if (!inside(d)) return;
        const a = split(start),
          b = split(end);
        sheets.GST.push([
          d.slice(0, 10),
          sale.invoiceNumber || sale.reference,
          i.hsn || "—",
          (total - end + start) / 100,
          ...b.map((n, j) => (n - a[j]) / 100),
        ]);
      }
      row(sale.createdAt, i.lineMinor ?? i.quantity * i.priceMinor, 0, tax);
      let returned = 0;
      for (const r of sale.refunds.filter((r) => r.batch === i.batch)) {
        const before = Math.round((returned * tax) / i.quantity);
        returned += r.quantity;
        row(
          r.at,
          -r.amountMinor,
          Math.round((returned * tax) / i.quantity),
          before,
        );
      }
    }
  }
  return sheets;
}
