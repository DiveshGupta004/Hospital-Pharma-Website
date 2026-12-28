import { useState } from "react";
import { usePortal } from "../context/PortalContext";
import { money, today, currency } from "../services/portal";
export default function Closing() {
  const { data } = usePortal();
  const [day, set] = useState(today()),
    [expenses, change] = useState("0");
  const onDay = (d) => d?.slice(0, 10) === day;
  let tax = 0,
    sales = 0,
    cost = 0,
    missing = 0,
    refund = 0,
    disposed = 0,
    paid = 0;
  const receipts = { Cash: 0, Card: 0, UPI: 0 };
  const disposal = data["inventory/movements"].filter(
    (x) => x.movement.kind === "disposal" && onDay(x.movement.at),
  );
  const batches = data["inventory/batches"];
  const expired = batches.filter(
    (b) => b.status === "expired" && b.quantity > 0,
  );
  for (const x of disposal) {
    const batch = batches.find(
      (b) => b.batchNumber === x.batchNumber && b.medicine === x.medicine,
    );
    if (batch?.costMinor == null) missing++;
    else disposed -= x.movement.change * batch.costMinor;
  }
  for (const o of data["work/orders"])
    for (const p of o.payments) if (onDay(p.at)) paid += p.amount;
  for (const s of data.sales) {
    if (s.currency !== currency) continue;
    if (onDay(s.createdAt)) {
      sales += s.totalMinor;
      for (const i of s.items) {
        tax += i.taxMinor || 0;
        if (i.costMinor == null) missing++;
        else cost += i.quantity * i.costMinor;
      }
    }
    for (const p of s.payments || [])
      if (onDay(p.at)) receipts[p.method] += p.amountMinor;
    const returned = new Map();
    for (const r of s.refunds) {
      const i = s.items.find((x) => x.batch === r.batch),
        n = returned.get(r.batch) || 0;
      if (onDay(r.at)) {
        refund += r.amountMinor;
        const part = (q) => Math.round(((i.taxMinor || 0) * q) / i.quantity);
        tax -= part(n + r.quantity) - part(n);
      }
      returned.set(r.batch, n + r.quantity);
    }
  }
  const result =
    sales - refund - tax - cost - disposed - Math.round(Number(expenses) * 100);
  return (
    <section className="plus sheet padded">
      <div className="tools">
        <h2>Daily closing · {currency}</h2>
        <label>
          UTC date
          <input
            type="date"
            value={day}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Other expenses (preview)
          <input
            type="number"
            min="0"
            step=".01"
            value={expenses}
            onChange={(e) => change(e.target.value)}
          />
        </label>
      </div>
      <div className="metrics">
        {Object.entries({
          "Net sales": sales - refund,
          GST: tax,
          "Goods sold": cost,
          "Disposal cost": disposed,
          ...receipts,
          "Supplier payments": paid,
        }).map(([name, n]) => (
          <div key={name}>
            {name}
            <strong>{money(n)}</strong>
          </div>
        ))}
      </div>
      <h3>
        {missing
          ? "Profit unavailable · missing cost on " + missing + " entries"
          : Number(expenses) >= 0
            ? "Estimated " +
              (result < 0 ? "loss" : "profit") +
              " · " +
              money(Math.abs(result))
            : "Check expenses"}
      </h3>
      <p>
        Payments are net of cash, UPI or card refunds. Returned goods stay
        written off. Supplier payments are shown separately from cost of goods
        sold.
      </p>
      <details>
        <summary>Expired stock now · {expired.length}</summary>
        {expired.map((b) => (
          <p key={b._id}>
            {data.drug(b.medicine)} · {b.batchNumber} · {b.quantity} units
          </p>
        ))}
      </details>
      <details>
        <summary>Disposals on selected date · {disposal.length}</summary>
        {disposal.map((x) => (
          <p key={x.movement._id}>
            {x.batchNumber} · {-x.movement.change} units · {x.movement.reason}
          </p>
        ))}
      </details>
    </section>
  );
}
