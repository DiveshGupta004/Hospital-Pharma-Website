import { useState } from "react";
import { money, currency } from "../../services/portal";
export default function RevenueChart({ items }) {
  const [days, choose] = useState(7),
    [focus, set] = useState(null);
  const values = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - i - 1) * 86400000);
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      label: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
      n:
        items.find((x) => x.period === key && x.currency === currency)
          ?.netMinor || 0,
    };
  });
  const peak = Math.max(...values.map((d) => Math.abs(d.n)), 100);
  const selected = values.find((d) => d.key === focus);
  return (
    <div className="sheet chart">
      <div className="row">
        <h2>Net revenue</h2>
        <select
          aria-label="Chart period"
          value={days}
          onChange={(e) => {
            choose(Number(e.target.value));
            set(null);
          }}
        >
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </div>
      <strong>
        {money(selected ? selected.n : values.reduce((a, b) => a + b.n, 0))}
      </strong>
      <small>{selected ? selected.label : "Total"} · UTC</small>
      <div className="plot" onMouseLeave={() => set(null)}>
        {values.map((v, i) => (
          <button
            key={v.key}
            aria-label={v.label + " " + money(v.n)}
            onMouseEnter={() => set(v.key)}
            onFocus={() => set(v.key)}
            onBlur={() => set(null)}
            onClick={() => set(v.key)}
          >
            <span
              style={{
                height: Math.max(2, (Math.abs(v.n) / peak) * 100) + "%",
                background:
                  v.n < 0 ? "#e05353" : v.n === 0 ? "#ccd9e8" : undefined,
              }}
            />
            <small>{i % Math.ceil(days / 7) === 0 ? v.label : ""}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
