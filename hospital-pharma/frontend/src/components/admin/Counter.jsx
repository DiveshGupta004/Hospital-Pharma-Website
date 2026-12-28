import SearchSelect from "../common/SearchSelect.jsx";
import { ui } from "../../services/labels";
import { useEffect, useState } from "react";
import { usePortal } from "../../context/PortalContext";
import { useAuth } from "../../context/AuthContext";
import { allocate } from "../../services/dispensing";
import { ref, label } from "../../services/portal";
import Register from "./Register";
import { held } from "../../services/held";
export default function Counter({
  cart,
  values,
  update,
  set,
  rows,
  reference,
  setRef,
  blank,
}) {
  const { data, notify, confirm } = usePortal(),
    { session } = useAuth();
  const [medicine, select] = useState(""),
    [qty, units] = useState("1");
  const key = session.staff.id;
  const [saved, store] = useState(() => held.get(key) || []);
  function save(next) {
    if (!held.set(key, next)) {
      notify("Storage unavailable");
      return false;
    }
    store(next);
    return true;
  }
  useEffect(() => {
    function handler(e) {
      if (document.querySelector("dialog[open]")) return;
      const el = { F2: "#counter-med", F4: "#hold", F8: "#review" }[e.key];
      if (el) {
        e.preventDefault();
        if (e.key === "F2") document.querySelector(el)?.focus();
        else document.querySelector(el)?.click();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  function hold() {
    if (!save([...saved, { cart, values, reference }])) return;
    update({});
    set(blank);
    setRef(ref());
    notify("Bill held in this tab");
  }
  function resume(b) {
    if (
      Object.entries(b.cart).some(
        ([id, n]) => !rows.some((r) => r._id === id && r.quantity >= n),
      )
    )
      return notify("Stock changed. Check the held bill.");
    if (!save(saved.filter((x) => x !== b))) return;
    update(b.cart);
    set({ ...b.values, paidBy: "", cash: "" });
    setRef(b.reference);

    notify("Check current prices and payment before checkout");
  }
  const linked = values.requestId || values.exchange;
  return (
    <>
      <Register />
      <section className="sheet padded plus">
        <h2>{ui("Quick sale")}</h2>
        <form
          className="tools"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              update(
                allocate(rows, [{ medicine, quantity: Number(qty) }], cart),
              );
              units("1");
              notify("Earliest expiry selected");
            } catch (err) {
              notify(err.message);
            }
          }}
        >
          <label>
            {ui("Medicine · F2")}{" "}
            <SearchSelect
              id="counter-med"
              required
              value={medicine}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">{ui("Select medicine")}</option>
              {data.medicines
                .filter((m) => rows.some((b) => b.medicine === m._id))
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    {label(m)} · {m.manufacturer} ·{" "}
                    {[m.rack, m.shelf].filter(Boolean).join("/")}
                  </option>
                ))}
            </SearchSelect>
          </label>
          <label>
            {ui("Units")}{" "}
            <input
              style={{ maxWidth: 100 }}
              type="number"
              min="1"
              required
              value={qty}
              onChange={(e) => units(e.target.value)}
            />
          </label>
          <button className="primary">{ui("Add by earliest expiry")}</button>
          <button
            id="hold"
            type="button"
            disabled={!Object.keys(cart).length || linked || saved.length >= 10}
            onClick={hold}
          >
            {ui("Hold · F4")}{" "}
          </button>
        </form>
        <small>
          {ui(
            "F8 to review · Held bills survive refresh until sign out. Stock is not reserved.",
          )}{" "}
        </small>
        {saved.map((b, i) => (
          <div key={b.reference} className="buttons">
            {ui("Bill")} {i + 1} · {Object.keys(b.cart).length} {ui("batches")}{" "}
            <button
              disabled={!!Object.keys(cart).length || linked}
              onClick={() => resume(b)}
            >
              {ui("Resume")}{" "}
            </button>
            <button
              onClick={() =>
                confirm("Discard held bill?", b.reference, () =>
                  save(saved.filter((x) => x !== b)),
                )
              }
            >
              {ui("Discard")}{" "}
            </button>
          </div>
        ))}
      </section>
    </>
  );
}
