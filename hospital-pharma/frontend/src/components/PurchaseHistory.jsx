import { ui } from "../services/labels";
import { useState } from "react";
import { net } from "../services/portal";
import { outstanding } from "../services/dispensing";
import { exportBook } from "../pharmaPlus/excel";
export default function PurchaseHistory({ sales, children }) {
  const [q, search] = useState(""),
    [start, from] = useState(""),
    [end, to] = useState(""),
    [status, pick] = useState(""),
    [error, warn] = useState("");
  const rows = sales.filter(
    (s) =>
      (!start || s.createdAt.slice(0, 10) >= start) &&
      (!end || s.createdAt.slice(0, 10) <= end) &&
      (!status ||
        (status === "Due"
          ? outstanding(s) > 0
          : status === "Returned"
            ? s.refunds.length > 0
            : outstanding(s) === 0)) &&
      [
        s.invoiceNumber || s.reference,
        s.createdAt,
        ...s.items.map((i) => i.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim()),
  );
  function statement() {
    exportBook({
      Purchases: [
        ["Date", "Invoice", "Medicines", "Currency", "Net", "Balance"],
        ...rows.map((s) => [
          s.createdAt.slice(0, 10),
          s.invoiceNumber || s.reference,
          s.items.map((i) => i.name + " × " + i.quantity).join(", "),
          s.currency,
          net(s) / 100,
          outstanding(s) / 100,
        ]),
      ],
    }).catch((e) => warn(e.message));
  }
  return (
    <>
      <div className="flex flex-wrap gap-3 items-end">
        <label>
          {ui("Medicine or invoice")}{" "}
          <input
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <label>
          {ui("From")}{" "}
          <input
            type="date"
            max={end}
            value={start}
            onChange={(e) => from(e.target.value)}
          />
        </label>
        <label>
          {ui("Through")}{" "}
          <input
            type="date"
            min={start}
            value={end}
            onChange={(e) => to(e.target.value)}
          />
        </label>
        <label>
          {ui("Status")}{" "}
          <select value={status} onChange={(e) => pick(e.target.value)}>
            <option value="">{ui("All")}</option>
            {["Due", "Settled", "Returned"].map((k) => (
              <option key={k} value={k}>
                {ui(k)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" disabled={!rows.length} onClick={statement}>
          {ui("Download statement")}{" "}
        </button>
      </div>
      {error && <p role="alert">{ui(error)}</p>}
      {!rows.length && <p>{ui("No matching purchases.")}</p>}
      {rows.map(children)}
    </>
  );
}
