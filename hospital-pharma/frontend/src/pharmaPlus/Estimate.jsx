import { money } from "../services/portal";
export default function Estimate({ values: v, set, rows, lines, problem }) {
  const change = (key, x) => set({ ...v, [key]: x });
  function print() {
    document.body.classList.add("estimatePrint");
    try {
      window.print();
    } finally {
      document.body.classList.remove("estimatePrint");
    }
  }
  return (
    <details
      open
      className={"plus sheet padded estimate " + (v.narrow ? "narrow" : "")}
    >
      <summary>Tax, payment and patient</summary>
      <div className="metrics">
        <label>
          Patient ID (optional)
          <input
            value={v.patient}
            onChange={(e) => change("patient", e.target.value.trim())}
            placeholder="From patient portal"
          />
        </label>
        <label>
          Payment record
          <select
            value={v.paidBy}
            onChange={(e) => change("paidBy", e.target.value)}
          >
            <option value="">Unpaid</option>
            {["Cash", "UPI", "Card"].map((m) => (
              <option key={m} value={m}>
                Received · {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          Discount %
          <input
            inputMode="decimal"
            value={v.discount}
            onChange={(e) => change("discount", e.target.value)}
          />
        </label>
      </div>
      <label>
        <input
          type="checkbox"
          checked={v.included}
          onChange={(e) => change("included", e.target.checked)}
        />{" "}
        Prices include GST
      </label>
      {rows.map((r, i) => (
        <div className="tools" key={r.id}>
          <span>
            {r.name} × {r.qty} · {money(r.price)} each
          </span>
          <label>
            GST %
            <input
              inputMode="decimal"
              value={v.rates[r.id] ?? "0"}
              onChange={(e) =>
                change("rates", { ...v.rates, [r.id]: e.target.value })
              }
            />
          </label>
          {lines[i] && <b>{money(lines[i][3])}</b>}
        </div>
      ))}
      {problem ? (
        <p role="alert">{problem}</p>
      ) : (
        <>
          <p>Checkout preview</p>
          {["Discount", "Taxable", "GST", "Total"].map((name, i) => (
            <strong key={i}>
              {name} {money(lines.reduce((n, l) => n + l[i], 0))}　
            </strong>
          ))}
          <div className="hidePrint">
            <button onClick={() => change("narrow", !v.narrow)}>
              {v.narrow ? "Full page" : "80 mm receipt"}
            </button>
            <button onClick={print}>Print preview</button>
          </div>
        </>
      )}
    </details>
  );
}
