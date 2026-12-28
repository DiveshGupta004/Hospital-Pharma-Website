import { useState } from "react";
import { stats } from "./core";
import { usePortal } from "../context/PortalContext";
import { money, currency } from "../services/portal";
export default function Insights() {
  const { data, token } = usePortal();
  const [days, set] = useState(30),
    [code, pick] = useState(currency),
    [log, show] = useState([]);
  const codes = [
    ...new Set([
      currency,
      ...data.sales.map((s) => s.currency).filter(Boolean),
    ]),
  ];
  const s = stats(data.sales, days, code);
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
    a.download = "sales-" + days + "d-" + code + ".csv";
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
    <section className="plus sheet padded">
      <div className="tools">
        <h2>Sales overview</h2>
        <select
          aria-label="Period"
          value={days}
          onChange={(e) => set(+e.target.value)}
        >
          {[1, 7, 30, 365].map((n) => (
            <option value={n} key={n}>
              {n === 1 ? "Today" : "Last " + n + " days"}
            </option>
          ))}
        </select>
        <select
          aria-label="Currency"
          value={code}
          onChange={(e) => pick(e.target.value)}
        >
          {codes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button onClick={download}>CSV for Excel</button>
        <button onClick={() => window.print()}>Print / PDF</button>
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
      <p>Net revenue · UTC periods with activity</p>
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
          {s.series[0][0]} – {s.series.at(-1)[0]} · Select a bar for details
        </p>
      )}
      <h3>Top medicines by units sold before returns</h3>
      {s.top.map(([name, n]) => (
        <p key={name}>
          {name} · {n}
        </p>
      ))}
      <button onClick={activity}>Recent activity</button>
      {log.map((x, i) => (
        <p key={i}>{x}</p>
      ))}
    </section>
  );
}
