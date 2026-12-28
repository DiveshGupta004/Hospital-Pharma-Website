import { ui } from "../services/labels";
import { readBook } from "./excel";
import { money } from "../services/portal";
import { useState } from "react";
import { usePortal } from "../context/PortalContext";
import { parse } from "./core";
export default function BatchTools({ onAdd }) {
  const { data, send, admin, open } = usePortal();
  const batches = data["inventory/batches"];
  const [code, set] = useState(""),
    [msg, note] = useState("");
  const [raw, edit] = useState(""),
    [busy, lock] = useState(false);
  const list = code.trim()
    ? batches.filter(
        (b) => b.batchNumber.toUpperCase() === code.trim().toUpperCase(),
      )
    : [];

  let preview = [],
    invalid = "";
  const stock = new Map();
  function count(id, n) {
    stock.set(id, (stock.get(id) || 0) + n);
  }
  for (const b of batches)
    if (b.status === "available") count(b.medicine, b.quantity);
  for (const o of data["work/orders"] || [])
    if (o.status === "Ordered") count(o.medicine, o.quantity);
  const plan = data.medicines
    .filter((m) => !m.archived)
    .map((m) => [m._id, (m.lowStock ?? 10) - (stock.get(m._id) || 0)])
    .filter(([, n]) => n > 0);
  function order(medicine, quantity) {
    open({
      title: "New purchase order",
      body: data.drug(medicine),
      initial: { quantity },
      fields: [
        ["reference", "Order reference"],
        ["supplier", "Supplier", data.suppliers.map((s) => [s._id, s.name])],
        ["quantity", "Units", "number", false, { min: 1 }],
        ["costMinor", "Unit cost", "money", false, { min: 0.01 }],
      ],
      submit: (d) => send("work/orders", { ...d, medicine }),
    });
  }
  try {
    preview = parse(raw);
  } catch (e) {
    invalid = e.message;
  }
  async function load(file) {
    if (busy) return;
    lock(true);
    edit("");
    try {
      edit(await readBook(file));
      note("Check the preview before importing.");
    } catch (e) {
      note(e.message);
    } finally {
      lock(false);
    }
  }
  async function scan(e) {
    const file = e.target.files[0];
    if (!file) return;
    set("");
    let bitmap;
    try {
      if (!window.BarcodeDetector)
        throw Error(
          "Use a USB scanner or type the batch number in this browser.",
        );
      bitmap = await createImageBitmap(file);
      const hits = await new window.BarcodeDetector().detect(bitmap);
      if (hits.length !== 1) throw Error("Choose an image with one code");
      set(hits[0].rawValue);
      note("");
    } catch (err) {
      note(err.message);
    } finally {
      bitmap?.close();
      e.target.value = "";
    }
  }
  async function submit() {
    if (
      !preview.length ||
      invalid ||
      busy ||
      !window.confirm(
        "Add " + preview.length + " medicines? This does not create stock.",
      )
    )
      return;
    lock(true);
    let done = 0;
    try {
      for (const row of preview) {
        await send("medicines", row);
        done++;
      }
      note(done + " medicines created");
    } catch (e) {
      note(
        done +
          " created. Check the catalog before retrying the remaining rows. " +
          e.message,
      );
    } finally {
      edit(
        raw
          .trim()
          .split(/\r?\n/)
          .filter((s) => s.trim())
          .slice(done)
          .join("\n"),
      );
      lock(false);
    }
  }
  return (
    <section className="plus sheet padded">
      <div className="tools">
        <label>
          {ui("Batch scanner")}{" "}
          <input
            type="search"
            value={code}
            placeholder={ui("Scan or type batch number")}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          {ui("Barcode or QR photo")}{" "}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={scan}
          />
        </label>
      </div>
      {code && !list.length && (
        <p>
          {ui("No matching batch. The code must contain the batch number.")}
        </p>
      )}
      {list.map((b) => (
        <p key={b._id}>
          {data.drug(b.medicine)} · {ui(b.status)} ·{" "}
          {String(b.expiryDate).slice(0, 10)}
          {onAdd &&
            b.status === "available" &&
            data.meds.get(b.medicine)?.priceMinor > 0 && (
              <button type="button" onClick={() => onAdd(b)}>
                {ui("Add to sale")}{" "}
              </button>
            )}
        </p>
      ))}
      {msg && <p role="status">{ui(msg)}</p>}

      {!onAdd && admin && (
        <details>
          <summary>
            {ui("Reorder suggestions")} · {plan.length}
          </summary>
          <p>{ui("Minimum stock less available and ordered units")}</p>
          {plan.map(([id, n]) => (
            <p key={id}>
              {data.drug(id)} · {n}{" "}
              <button onClick={() => order(id, n)}>
                {ui("New purchase order")}
              </button>
            </p>
          ))}
          {!plan.length && ui("All targets met.")}
        </details>
      )}
      {!onAdd && admin && (
        <details>
          <summary>{ui("Bulk catalog import")}</summary>
          <p>
            {ui(
              "Paste Excel cells without headings. Use name, strength, form, manufacturer, category, price and optional HTTPS image URL in that order. Up to 100 rows.",
            )}{" "}
          </p>
          <label
            className="inbox"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              load(e.dataTransfer.files[0]);
            }}
          >
            {ui("Drop Excel file here · prices in INR")}{" "}
            <input
              type="file"
              accept=".xlsx"
              disabled={busy}
              onChange={(e) => load(e.target.files[0])}
            />
          </label>
          <textarea
            aria-label={ui("Medicine rows")}
            rows={5}
            disabled={busy}
            value={raw}
            onChange={(e) => edit(e.target.value)}
          />
          {ui(invalid) ||
            preview.map((m, i) => (
              <p key={i}>
                {m.name} · {m.strength} · {money(m.priceMinor)}
              </p>
            ))}
          <button
            type="button"
            disabled={!!invalid || !preview.length || busy}
            onClick={submit}
          >
            {ui(busy ? "Adding…" : "Confirm import")}
          </button>
        </details>
      )}
    </section>
  );
}
