import { ui } from "../services/labels";
import JsBarcode from "jsbarcode";
import { money, net, date } from "../services/portal";
function print(lines, code) {
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) return window.alert("Allow print pop-ups for this site.");
  const d = w.document;
  const style = d.createElement("style");
  style.textContent =
    "@page{margin:3mm}body{width:72mm;font:12px monospace;color:black;overflow-wrap:anywhere}svg{max-width:100%;height:auto}h2{font:700 16px sans-serif;border-bottom:1px dashed;padding-bottom:8px}";
  d.head.append(style);
  lines.forEach((text, i) => {
    const el = d.createElement(i ? "p" : "h2");
    el.textContent = text;
    d.body.append(el);
  });
  if (code) {
    const svg = d.createElementNS("http://www.w3.org/2000/svg", "svg");
    d.body.append(svg);
    JsBarcode(svg, code, { format: "CODE128", height: 58, fontSize: 16 });
  }
  w.onafterprint = () => w.close();
  w.focus();
  w.print();
}
export function Label({ batch: b, medicine: m }) {
  const valid = /^[ -~]+$/.test(b.batchNumber);
  return (
    <button
      onClick={() =>
        print(
          [
            m.name + " " + m.strength + " " + m.form,
            "Batch " +
              b.batchNumber +
              " · Exp " +
              String(b.expiryDate).slice(0, 10),
            m.priceMinor != null ? money(m.priceMinor) + " / unit" : "",
          ],
          valid ? b.batchNumber : null,
        )
      }
    >
      {ui(valid ? "Barcode label" : "Text label")}
    </button>
  );
}
import { useRef, useState } from "react";
import { usePortal } from "../context/PortalContext";
import { outstanding } from "../services/dispensing";
function Preview({ sale: s }) {
  const [thermal, set] = useState(false),
    paper = useRef(null);
  const fmt = (n) => money(n, s.currency);
  function output() {
    const w = window.open("", "_blank");
    if (!w) return window.alert(ui("Allow pop-ups to print."));
    const d = w.document;
    d.title = s.invoiceNumber || s.reference;
    const css = d.createElement("style");
    css.textContent =
      (thermal
        ? "@page{margin:3mm}body{width:72mm}"
        : "@page{size:A4;margin:14mm}") +
      "body{margin:0}p,h3{margin:.4em 0}section{break-inside:avoid}";
    d.head.append(css);
    d.body.append(paper.current.cloneNode(true));
    w.onafterprint = () => w.close();
    w.focus();
    w.print();
  }
  const row = (key, val) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
      <span>{ui(key)}</span>
      <b>{val}</b>
    </div>
  );
  return (
    <>
      <div className="buttons">
        <button
          aria-pressed={!thermal}
          className={!thermal ? "primary" : ""}
          onClick={() => set(false)}
        >
          A4
        </button>
        <button
          className={thermal ? "primary" : ""}
          aria-pressed={thermal}
          onClick={() => set(true)}
        >
          {ui("80 mm receipt")}
        </button>
        <button onClick={output}>{ui("Print / Save PDF")}</button>
      </div>
      <article
        ref={paper}
        style={{
          background: "white",
          color: "#101923",
          width: "100%",
          maxWidth: thermal ? "72mm" : "100%",
          font: thermal ? "12px/1.45 monospace" : "14px/1.5 sans-serif",
          margin: "12px auto",
          padding: 8,
          boxSizing: "border-box",
          overflowWrap: "anywhere",
        }}
      >
        <h3>{s.hospital || ui("Hospital Pharmacy")}</h3>
        <p>
          {s.address} {s.phone}
        </p>
        {s.gstin && row("GSTIN", s.gstin)}
        {s.licence && row("Drug licence", s.licence)}
        {row("Invoice", s.invoiceNumber || s.reference)}
        {row("Date", date(s.createdAt))}
        {s.items.map((i) => {
          const tax = i.taxMinor || 0;
          return (
            <section
              key={i.batch}
              style={{ padding: "9px 0", borderTop: "1px dashed #999" }}
            >
              <b>{i.name}</b>
              <div>
                {ui("Batch")} {i.batchNumber} · HSN {i.hsn || "—"}
              </div>
              {row(
                i.quantity + " × " + fmt(i.priceMinor),
                fmt(i.lineMinor ?? i.priceMinor * i.quantity),
              )}
              {!!i.discountMinor && row("Discount", fmt(i.discountMinor))}
              {row("GST " + (i.gstBps || 0) / 100 + "%", fmt(tax))}
              {!!tax &&
                s.interstate != null &&
                (s.interstate ? (
                  row("IGST", fmt(tax))
                ) : (
                  <>
                    {row("CGST", fmt(Math.floor(tax / 2)))}
                    {row("SGST", fmt(Math.ceil(tax / 2)))}
                  </>
                ))}
            </section>
          );
        })}
        <section style={{ borderTop: "2px solid", paddingTop: 8 }}>
          {row("Total", fmt(s.totalMinor))}
          {row("Returns", fmt(s.totalMinor - net(s)))}
          {row("Net", fmt(net(s)))}
          {(s.payments || []).map((p, i) => (
            <div key={i}>
              {row(date(p.at) + " · " + ui(p.method), fmt(p.amountMinor))}
            </div>
          ))}
          {row(
            outstanding(s) < 0 ? "Refund owed" : "Outstanding balance",
            fmt(Math.abs(outstanding(s))),
          )}
        </section>
      </article>
    </>
  );
}
export function Receipt({ sale }) {
  const { open } = usePortal();
  return (
    <button
      onClick={() =>
        open({ title: "Invoice preview", body: <Preview sale={sale} /> })
      }
    >
      {ui("Invoice preview")}
    </button>
  );
}
