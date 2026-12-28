import { ui } from "../services/labels";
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
      <summary>{ui("Tax, payment and patient")}</summary>
      <label>
        {ui("Supply type")}{" "}
        <select
          value={v.interstate ? "inter" : "local"}
          onChange={(e) => change("interstate", e.target.value === "inter")}
        >
          <option value="local">{ui("Intra-state · CGST + SGST")}</option>
          <option value="inter">{ui("Interstate · IGST")}</option>
        </select>
      </label>
      <p>
        {v.interstate
          ? "IGST " + money(lines.reduce((n, l) => n + l[2], 0))
          : "CGST " +
            money(lines.reduce((n, l) => n + Math.floor(l[2] / 2), 0)) +
            " · SGST " +
            money(lines.reduce((n, l) => n + Math.ceil(l[2] / 2), 0))}
      </p>
      <div className="metrics">
        <label>
          {ui("Patient ID (optional)")}{" "}
          <input
            readOnly={!!v.exchange || !!v.requestId}
            value={v.patient}
            onChange={(e) => change("patient", e.target.value.trim())}
            placeholder={ui("From patient portal")}
          />
        </label>
        <label>
          {ui("Payment record")}{" "}
          <select
            value={v.paidBy}
            onChange={(e) => change("paidBy", e.target.value)}
          >
            <option value="">{ui("Unpaid")}</option>
            <option value="Split">{ui("Split payment")}</option>
            {["Cash", "UPI", "Card"].map((m) => (
              <option key={ui(m)} value={ui(m)}>
                {ui("Received ·")} {ui(m)}
              </option>
            ))}
          </select>
        </label>
        {v.paidBy === "Split" && (
          <>
            <label>
              {ui("Cash (₹)")}{" "}
              <input
                inputMode="decimal"
                value={v.cash || ""}
                onChange={(e) => change("cash", e.target.value)}
              />
            </label>
            <label>
              {ui("Remainder ·")}{" "}
              {money(
                lines.reduce((n, l) => n + l[3], 0) -
                  Math.round((Number(v.cash) || 0) * 100),
              )}
              <select
                value={v.other || "UPI"}
                onChange={(e) => change("other", e.target.value)}
              >
                <option>UPI</option>
                <option value="Card">{ui("Card")}</option>
              </select>
            </label>
          </>
        )}
        <label>
          {ui("Discount %")}{" "}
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
        {ui("Prices include GST")}{" "}
      </label>
      {rows.map((r, i) => (
        <div className="tools" key={r.id}>
          <span>
            {r.name} × {r.qty} · {money(r.price)} {ui("each")}{" "}
          </span>
          <label>
            {ui("GST %")}{" "}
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
        <p role="alert">{ui(problem)}</p>
      ) : (
        <>
          <p>{ui("Checkout preview")}</p>
          {["Discount", "Taxable", "GST", "Total"].map((name, i) => (
            <strong key={i}>
              {ui(name)} {money(lines.reduce((n, l) => n + l[i], 0))}　
            </strong>
          ))}
          <div className="hidePrint">
            <button onClick={() => change("narrow", !v.narrow)}>
              {ui(v.narrow ? "Full page" : "80 mm receipt")}
            </button>
            <button onClick={print}>{ui("Print preview")}</button>
          </div>
        </>
      )}
    </details>
  );
}
