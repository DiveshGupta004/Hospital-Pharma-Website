import { ui } from "../services/labels";
import Books from "./Books.jsx";
import { ledgers } from "./books.js";
import { summary } from "./monthly";
import { exportBook } from "./excel";
import { today } from "../services/portal";
import { useState } from "react";
import { stats } from "./core";
import { usePortal } from "../context/PortalContext";
import { money, currency } from "../services/portal";
export default function Insights() {
  const { data, token, notify } = usePortal();
  const [days, set] = useState(30),
    [code, pick] = useState(currency),
    [log, show] = useState([]);
  const codes = [
    ...new Set([
      currency,
      ...data.sales.map((s) => s.currency).filter(Boolean),
    ]),
  ];
  const [start, begin] = useState(""),
    [end, finish] = useState("");
  const fy = Number(today().slice(0, 4)) - (today().slice(5, 7) < "04" ? 1 : 0);
  const years = Array.from({ length: 10 }, (_, i) => fy - i);
  const to = end || today(),
    from =
      start ||
      new Date(Date.parse(to) - (days - 1) * 86400000)
        .toISOString()
        .slice(0, 10);
  const span = 1 + (Date.parse(to) - Date.parse(from)) / 86400000;
  const s = stats(
    data.sales,
    Math.max(0, span),
    code,
    Date.parse(to) + 86399999,
  );
  const { months, suppliers } = summary(data, from, to, code);
  const peak = Math.max(1, ...months.map((row) => Math.abs(row[1])));
  function excel() {
    exportBook({
      Revenue: [
        ["Start", from, "End", to],
        ["Period", "Net " + code],
        ...s.series.map(([d, n]) => [d, n / 100]),
      ],
      Medicines: [["Medicine", "Gross units"], ...s.top],
      Margin: [
        ["Month", "Est. result " + code],
        ...months.map(([m, n]) => [m, n === null ? "Missing cost" : n / 100]),
      ],
      Suppliers: [
        ["Supplier", "Orders", "Received", "Value INR"],
        ...suppliers,
      ],
    }).catch((e) => notify(e.message));
  }
  const max = Math.max(1, ...s.series.map((x) => Math.abs(x[1])));
  const fmt = (n) => money(n, code);
  function download() {
    const rows = [
      ["UTC period", "Net " + code],
      ...s.series.map(([d, n]) => [d, n / 100]),
      [],
      ["Medicine", "Gross units"],
      ...s.top,
    ];
    const csv = rows
      .map((row) =>
        row
          .map(
            (v) =>
              '"' +
              (typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" : "") +
              String(v).replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "sales-" + from + "-" + to + "-" + code + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  async function activity() {
    try {
      const r = await fetch("/api/audit?limit=10", {
        headers: { Authorization: "Bearer " + token },
      });
      if (!r.ok) throw Error();
      const result = await r.json();
      show(
        result.items.map((a) =>
          [a.createdAt, a.method, a.path, a.status].join(" · "),
        ),
      );
    } catch {
      show(["Activity unavailable"]);
    }
  }
  return (
    <>
      <section className="plus sheet padded">
        <div className="tools">
          <h2>{ui("Sales overview")}</h2>
          <label>
            {ui("Financial year")}
            <select
              value={
                years.find(
                  (y) => start === y + "-04-01" && end === y + 1 + "-03-31",
                ) ?? ""
              }
              onChange={(e) => {
                const y = Number(e.target.value);
                begin(y ? y + "-04-01" : "");
                finish(y ? y + 1 + "-03-31" : "");
              }}
            >
              <option value="">{ui("Period")}</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}–{y + 1}
                </option>
              ))}
            </select>
          </label>
          <select
            aria-label={ui("Period")}
            value={start ? "" : days}
            onChange={(e) => {
              begin("");
              finish("");
              set(+e.target.value);
            }}
          >
            <option disabled value="">
              {ui("Custom dates")}{" "}
            </option>
            {[1, 7, 30, 365].map((n) => (
              <option value={n} key={n}>
                {ui(n === 1 ? "Today" : "Last " + n + " days")}
              </option>
            ))}
          </select>
          <select
            aria-label={ui("Currency")}
            value={code}
            onChange={(e) => pick(e.target.value)}
          >
            {codes.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <label>
            {ui("From")}{" "}
            <input
              type="date"
              value={start}
              max={to}
              onChange={(e) => begin(e.target.value)}
            />
          </label>
          <label>
            {ui("Through")}{" "}
            <input
              type="date"
              min={start}
              value={end}
              onChange={(e) => finish(e.target.value)}
            />
          </label>
          {span <= 0 && <strong>{ui("Check date range")}</strong>}
          <button disabled={span <= 0} onClick={excel}>
            {ui("Download Excel")}{" "}
          </button>
          <button onClick={download}>{ui("CSV for Excel")}</button>
          <button onClick={() => window.print()}>{ui("Print / PDF")}</button>
        </div>
        <div className="metrics">
          {[
            ["Sales", s.count],
            ["Gross", fmt(s.gross)],
            ["Returns", fmt(s.refunds)],
            ["Net", fmt(s.net)],
          ].map(([k, v]) => (
            <div key={k}>
              {k}
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <p>{ui("Net revenue · UTC periods with activity")}</p>
        <div className="bars">
          {s.series.map(([d, n]) => (
            <button
              type="button"
              key={d}
              title={d + " " + fmt(n)}
              aria-label={d + " " + fmt(n)}
              onClick={() => show([d + " · " + fmt(n)])}
              style={{
                height: Math.max(4, (96 * Math.abs(n)) / max),
                background: n < 0 ? "#c4465a" : "#3268ed",
              }}
            />
          ))}
          {!s.series.length && "No transactions in this period."}
        </div>
        {s.series.length > 0 && (
          <p>
            {s.series[0][0]} – {s.series.at(-1)[0]}{" "}
            {ui("· Select a bar for details")}{" "}
          </p>
        )}
        <h3>{ui("Top medicines by units sold before returns")}</h3>
        {s.top.map(([name, n]) => (
          <p key={name}>
            {name} · {n}
            <meter
              className="block w-full"
              min="0"
              max={s.top[0][1]}
              value={n}
            />
          </p>
        ))}
        <h3>{ui("Monthly profit / loss estimate")}</h3>
        <p>
          {ui(
            "Excludes GST. INR includes recorded expenses. Returned units stay out of stock. INR includes disposal costs.",
          )}{" "}
        </p>
        {!months.length && <p>{ui("No activity")}</p>}
        {months.map(([m, n]) => (
          <div key={m}>
            {m} · {ui(n === null ? "Missing cost" : fmt(n))}
            {n !== null && (
              <div
                style={{
                  background: n < 0 ? "#c4465a" : "#148776",
                  height: 10,
                  borderRadius: 6,
                  width: (Math.abs(n) * 100) / peak + "%",
                }}
              />
            )}
          </div>
        ))}
        <h3>{ui("Supplier performance · orders placed in range")}</h3>
        {!suppliers.length && <p>{ui("No orders in range.")}</p>}
        {suppliers.map(([name, count, received, value], i) => (
          <p key={i}>
            {name} · {received}/{count} {ui("received (")}{" "}
            {Math.round((100 * received) / count)}%) ·{" "}
            {money(Math.round(value * 100))}
          </p>
        ))}
        <button onClick={activity}>{ui("Recent activity")}</button>
        {log.map((x, i) => (
          <p key={i}>{x}</p>
        ))}
      </section>
      {span > 0 && (
        <Books sheets={ledgers(data, from, to)} from={from} to={to} />
      )}
    </>
  );
}
