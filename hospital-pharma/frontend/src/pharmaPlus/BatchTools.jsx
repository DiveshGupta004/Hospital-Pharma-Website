import { useState } from "react";
import { usePortal } from "../context/PortalContext";
import { orders, parse } from "./core";
export default function BatchTools({ onAdd }) {
  const { data, send, admin } = usePortal();
  const batches = data["inventory/batches"];
  const [code, set] = useState(""),
    [msg, note] = useState(""),
    [target, goal] = useState(20);
  const [raw, edit] = useState(""),
    [busy, lock] = useState(false);
  const list = code.trim()
    ? batches.filter(
        (b) => b.batchNumber.toUpperCase() === code.trim().toUpperCase(),
      )
    : [];
  let plan = [],
    error = "",
    preview = [],
    invalid = "";
  try {
    plan = orders(data.medicines, batches, target);
  } catch (e) {
    error = e.message;
  }
  try {
    preview = parse(raw);
  } catch (e) {
    invalid = e.message;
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
          Batch scanner
          <input
            type="search"
            value={code}
            placeholder="Scan or type batch number"
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Barcode or QR photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={scan}
          />
        </label>
      </div>
      {code && !list.length && (
        <p>No matching batch. The code must contain the batch number.</p>
      )}
      {list.map((b) => (
        <p key={b._id}>
          {data.drug(b.medicine)} · {b.status} ·{" "}
          {String(b.expiryDate).slice(0, 10)}
          {onAdd &&
            b.status === "available" &&
            data.meds.get(b.medicine)?.priceMinor > 0 && (
              <button type="button" onClick={() => onAdd(b)}>
                Add to sale
              </button>
            )}
        </p>
      ))}
      {msg && <p role="status">{msg}</p>}
      {!onAdd && (
        <details>
          <summary>Reorder suggestions</summary>
          <label>
            Target units per medicine
            <input
              type="number"
              min="0"
              value={target}
              onChange={(e) => goal(Number(e.target.value))}
            />
          </label>
          <p>
            Based on available units only. Check outstanding orders before
            buying.
          </p>
          {error ||
            plan.map(([id, n]) => (
              <p key={id}>
                {data.drug(id)} · Order {n}
              </p>
            ))}
          {!error && !plan.length && "All targets met."}
        </details>
      )}
      {!onAdd && admin && (
        <details>
          <summary>Bulk catalog import</summary>
          <p>
            Paste Excel cells without headings. Use name, strength, form,
            manufacturer, category, price and optional HTTPS image URL in that
            order. Up to 100 rows.
          </p>
          <textarea
            aria-label="Medicine rows"
            rows={5}
            disabled={busy}
            value={raw}
            onChange={(e) => edit(e.target.value)}
          />
          {invalid ||
            preview.map((m, i) => (
              <p key={i}>
                {m.name} · {m.strength} · {(m.priceMinor / 100).toFixed(2)}
              </p>
            ))}
          <button
            type="button"
            disabled={!!invalid || !preview.length || busy}
            onClick={submit}
          >
            {busy ? "Adding…" : "Confirm import"}
          </button>
        </details>
      )}
    </section>
  );
}
