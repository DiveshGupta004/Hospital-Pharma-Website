import { ui } from "../services/labels";
import { useState } from "react";
import { usePortal } from "../context/PortalContext";
import { ref, today, money, date } from "../services/portal";
import { exportBook } from "./excel";
import DataTable from "../components/admin/DataTable";
export default function Books({ sheets, from, to }) {
  const { open, send, notify, data } = usePortal();
  const [tab, set] = useState("Expenses"),
    [q, search] = useState("");
  const [head, ...rows] = sheets[tab];
  const filtered = rows.filter((row) =>
    row.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  function add() {
    const reference = ref();
    open({
      title: "Record expense",
      body: "Expenses reduce the daily and monthly result. Enter operating costs only, excluding stock purchases.",
      fields: [
        ["day", "UTC date", "date", false, { max: today() }],
        ["category", "Category"],
        ["note", "Note"],
        ["amountMinor", "Amount", "money", false, { min: 0.01 }],
      ],
      initial: { day: today() },
      submit: (d) => send("accounts/expenses", { ...d, reference }),
    });
  }
  function correct(x) {
    open({
      title: "Correct expense",
      initial: x,
      fields: [
        ["day", "UTC date", "date", false, { max: today() }],
        ["category", "Category"],
        ["note", "Note"],
        ["amountMinor", "Amount", "money", false, { min: 0.01 }],
        ["reason", "Reason"],
      ],
      submit: (d) =>
        send(
          "pharmacy/expenses/" + x._id,
          { ...d, version: x.updatedAt },
          "PATCH",
        ),
    });
  }
  function print() {
    const w = window.open("", "_blank");
    if (!w) return notify("Allow pop-ups to print.");
    const doc = w.document;
    doc.title = tab + " · " + from + " – " + to;
    const title = doc.createElement("h2");
    title.textContent = doc.title;
    doc.body.append(title);
    const table = doc.createElement("table");
    doc.body.append(table);
    for (const row of [head, ...filtered]) {
      const tr = table.insertRow();
      for (const cell of row) {
        const td = tr.insertCell();
        td.textContent = String(row === head ? ui(cell) : (cell ?? "—"));
        td.style.cssText =
          "padding:6px;border-bottom:1px solid #ccc;overflow-wrap:anywhere;font:12px sans-serif";
      }
    }
    w.print();
  }
  return (
    <section className="sheet padded plus">
      <h2>{ui("Accounts · INR")}</h2>
      <details>
        <summary>{ui("Expense corrections")}</summary>
        <DataTable
          rows={data["accounts/expenses"].filter(
            (x) => x.day >= from && x.day <= to,
          )}
          search={(x) => x.category + " " + x.note}
          columns={[
            ["Date", "day"],
            ["Category", "category"],
            ["Note", "note"],
            ["Amount", (x) => money(x.amountMinor)],
            [
              "Action",
              (x) => <button onClick={() => correct(x)}>{ui("Edit")}</button>,
            ],
            [
              "Correction history",
              (x) => (
                <details>
                  <summary>{x.history?.length || 0}</summary>
                  {x.history?.map((h) => (
                    <p key={h._id}>
                      {date(h.at)} · {h.actor} · {h.reason}
                      <br />
                      {ui("Previous value")} · {h.day} · {h.category} · {h.note}{" "}
                      · {money(h.amountMinor)}
                    </p>
                  ))}
                </details>
              ),
            ],
          ]}
        />
      </details>
      <p>
        {from} – {to}{" "}
        {ui(
          "· Change dates in Sales overview. Outstanding shows current balances for invoices in range. Negative balances are refunds owed. Use Inventory movements to settle supplier returns.",
        )}{" "}
      </p>
      <div className="tools">
        <select
          aria-label={ui("Account report")}
          value={tab}
          onChange={(e) => {
            set(e.target.value);
            search("");
          }}
        >
          {Object.keys(sheets).map((k) => (
            <option key={k} value={k}>
              {ui(k)}
            </option>
          ))}
        </select>
        <input
          type="search"
          placeholder={ui("Filter report")}
          aria-label={ui("Filter report")}
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <button onClick={add}>{ui("Record expense")}</button>
        <button
          onClick={() =>
            exportBook({ [tab]: [head, ...filtered] }).catch((e) =>
              notify(e.message),
            )
          }
        >
          {ui("Export Excel")}{" "}
        </button>
        <button onClick={print}>{ui("Print / Save PDF")}</button>
      </div>
      <DataTable
        key={tab + q}
        rows={filtered}
        columns={head.map((h, i) => [
          h,
          (row) =>
            typeof row[i] === "number" && h !== "Units"
              ? row[i].toFixed(2)
              : h === "Entry"
                ? ui(row[i])
                : row[i],
        ])}
        empty={ui("No entries in this range.")}
      />
    </section>
  );
}
