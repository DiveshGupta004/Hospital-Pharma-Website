import { quote } from "../../pharmaPlus/core";
import { currency } from "../../services/portal";
const blank = {
  discount: "0",
  included: true,
  rates: {},
  patient: "",
  paidBy: "",
};
function pct(v) {
  if (!/^\d+(\.\d{1,2})?$/.test(v) || Number(v) > 100)
    throw Error("Rates must be 0 to 100 with up to two decimals.");
  return Math.round(Number(v) * 100);
}
import Estimate from "../../pharmaPlus/Estimate";
import BatchTools from "../../pharmaPlus/BatchTools";
import { useState } from "react";
import { ShoppingCart, Plus, Trash2 } from "lucide-react";
import Heading from "../../components/admin/Heading";
import Invoice from "../../components/admin/Invoice";
import DataTable from "../../components/admin/DataTable";
import { usePortal } from "../../context/PortalContext";
import { money, ref } from "../../services/portal";
export default function Billing() {
  const { data, send, open } = usePortal();
  const [cart, update] = useState({}),
    [bill, setBill] = useState(null),
    [reference, setRef] = useState(ref);
  const rows = data["inventory/batches"].filter(
    (b) =>
      b.status === "available" && data.meds.get(b.medicine)?.priceMinor > 0,
  );
  const price = (b) => data.meds.get(b.medicine).priceMinor;
  const chosen = rows.filter((b) => cart[b._id] !== undefined);
  const [values, set] = useState(blank);
  let lines = [],
    problem = "";
  try {
    lines = chosen.map((b) =>
      quote(
        price(b),
        cart[b._id],
        pct(values.discount),
        pct(values.rates[b._id] ?? "0"),
        values.included,
      ),
    );
    if (values.patient && !/^[0-9a-f]{24}$/i.test(values.patient))
      throw Error("Enter the 24-character ID from the patient portal.");
  } catch (e) {
    problem = e.message;
  }
  const total = lines.reduce((n, l) => n + l[3], 0);
  function change(b, n) {
    const next = { ...cart };
    if (n === null) delete next[b._id];
    else next[b._id] = n;
    update(next);
  }
  function review() {
    const items = chosen.map((b) => ({
      batchId: b._id,
      quantity: cart[b._id],
      gstBps: pct(values.rates[b._id] ?? "0"),
    }));
    open({
      title: "Review sale",
      body: (
        <>
          {chosen.map((b) => (
            <p key={b._id}>
              {data.drug(b.medicine)} · {b.batchNumber} × {cart[b._id]}
            </p>
          ))}
          <h3>{money(total)}</h3>
          <p>
            Completing this sale deducts stock. The server uses current prices.
            {values.paidBy
              ? "Confirm money already received via " + values.paidBy
              : "Balance will remain unpaid."}{" "}
            {values.patient && "Verify patient ID " + values.patient}
          </p>
        </>
      ),
      action: "Complete sale",
      submit: async () => {
        const sale = await send("sales", {
          reference,
          items,
          expectedMinor: total,
          expectedCurrency: currency,
          paidBy: values.paidBy || undefined,
          patient: values.patient || undefined,
          discountBps: pct(values.discount),
          inclusive: values.included,
        });
        setBill(sale);
        set(blank);
        update({});
        setRef(ref());
      },
    });
  }
  if (bill)
    return (
      <div className="sheet padded">
        <Heading title="Sale recorded" subtitle={bill.reference} />
        <h2>{money(bill.totalMinor, bill.currency)}</h2>
        <div className="buttons mt-5">
          <Invoice sale={bill} />
          <button className="primary" onClick={() => setBill(null)}>
            New sale
          </button>
        </div>
      </div>
    );
  return (
    <>
      <BatchTools onAdd={(b) => change(b, cart[b._id] ?? 1)} />
      {chosen.length > 0 && (
        <Estimate
          values={values}
          set={set}
          lines={lines}
          problem={problem}
          rows={chosen.map((b) => ({
            id: b._id,
            name: data.drug(b.medicine) + " " + b.batchNumber,
            price: price(b),
            qty: cart[b._id],
          }))}
        />
      )}
      {
        <>
          <Heading
            title="Billing"
            subtitle="Only priced medicines with available stock appear here."
          />
          <div className="duo">
            <DataTable
              rows={rows}
              search={(b) => data.drug(b.medicine) + " " + b.batchNumber}
              columns={[
                [
                  "Medicine",
                  (b) => (
                    <>
                      {data.drug(b.medicine)}
                      <small>
                        {b.batchNumber} · Expires {b.expiryDate}
                      </small>
                    </>
                  ),
                ],
                ["Stock", "quantity"],
                ["Unit price", (b) => money(price(b))],
                [
                  "Add",
                  (b) => (
                    <button
                      aria-label={"Add " + b.batchNumber}
                      onClick={() => change(b, (cart[b._id] || 0) + 1)}
                      disabled={
                        cart[b._id] >= b.quantity ||
                        (!cart[b._id] && chosen.length >= 20)
                      }
                    >
                      <Plus />
                    </button>
                  ),
                ],
              ]}
              empty="Receive stock and set medicine prices to start billing."
            />
            <div className="sheet padded">
              <h2>
                <ShoppingCart /> Current sale
              </h2>
              {!chosen.length && (
                <p className="empty">Choose a batch to add it to this sale.</p>
              )}
              {chosen.map((b, i) => (
                <div className="cartline" key={b._id}>
                  <b>{data.drug(b.medicine)}</b>
                  <small>
                    Batch {b.batchNumber} · {money(price(b))} each
                  </small>
                  <div className="row">
                    <input
                      type="number"
                      aria-label={"Quantity " + b.batchNumber}
                      min="1"
                      max={b.quantity}
                      value={cart[b._id]}
                      onChange={(e) =>
                        change(
                          b,
                          e.target.value === "" ? "" : Number(e.target.value),
                        )
                      }
                    />
                    <strong>{money(lines[i]?.[3] ?? 0)}</strong>
                    <button aria-label="Remove" onClick={() => change(b, null)}>
                      <Trash2 />
                    </button>
                  </div>
                </div>
              ))}
              <div className="row my-5">
                <b>Total</b>
                <h2>{money(total)}</h2>
              </div>
              {chosen.length !== Object.keys(cart).length && (
                <button onClick={() => update({})}>
                  Stock changed. Clear cart
                </button>
              )}
              <button
                className="primary w-full"
                onClick={review}
                disabled={
                  !!problem ||
                  !chosen.length ||
                  chosen.length !== Object.keys(cart).length ||
                  chosen.some(
                    (b) =>
                      !Number.isInteger(cart[b._id]) ||
                      cart[b._id] < 1 ||
                      cart[b._id] > b.quantity,
                  )
                }
              >
                Review sale
              </button>
              <small className="mt-4">
                Check sales history before retrying a timed-out sale.
              </small>
            </div>
          </div>
        </>
      }
    </>
  );
}
