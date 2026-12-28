import { ui } from "../../services/labels";
import Counter from "../../components/admin/Counter";
import { allocate } from "../../services/dispensing";
import { currentExchange, clearExchange } from "../../services/exchange";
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
  const [cart, update] = useState(() => {
      try {
        return allocate(
          data["inventory/batches"],
          currentExchange()?.lines || [],
        );
      } catch {
        return {};
      }
    }),
    [bill, setBill] = useState(null),
    [reference, setRef] = useState(ref);
  const rows = data["inventory/batches"].filter(
    (b) =>
      b.status === "available" && data.meds.get(b.medicine)?.priceMinor > 0,
  );
  const price = (b) => data.meds.get(b.medicine).priceMinor;
  const chosen = rows.filter((b) => cart[b._id] !== undefined);
  const [values, set] = useState(() => ({ ...blank, ...currentExchange() }));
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
  if (values.requestId) {
    const selected = new Map();
    for (const b of chosen)
      selected.set(b.medicine, (selected.get(b.medicine) || 0) + cart[b._id]);
    if (
      selected.size !== values.lines.length ||
      values.lines.some((l) => selected.get(l.medicine) !== l.quantity)
    )
      problem = ui("Match the reviewed medicines and quantities.");
  }
  const total = lines.reduce((n, l) => n + l[3], 0);
  const cash = Math.round(Number(values.cash) * 100);
  const split =
    values.paidBy === "Split"
      ? [
          { method: "Cash", amountMinor: cash },
          { method: values.other || "UPI", amountMinor: total - cash },
        ]
      : undefined;
  if (
    split &&
    (!/^\d+(\.\d{1,2})?$/.test(values.cash) || cash <= 0 || cash >= total)
  )
    problem = "Enter a cash portion greater than zero and less than the total.";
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
          {values.requestId && (
            <strong>
              {ui(
                "Confirm handover to the verified patient. This marks the prescription dispensed.",
              )}{" "}
            </strong>
          )}
          <p>
            {ui(
              values.interstate
                ? "Interstate · IGST"
                : "Intra-state · CGST + SGST",
            )}
          </p>
          <p>
            {ui(
              "Completing this sale deducts stock. The server uses current prices.",
            )}{" "}
            {split
              ? split
                  .map((p) => ui(p.method) + " " + money(p.amountMinor))
                  .join(" + ")
              : values.paidBy
                ? ui("Confirm money already received via") +
                  " " +
                  ui(values.paidBy)
                : ui("Balance will remain unpaid.")}{" "}
            {values.patient && ui("Verify patient ID") + " " + values.patient}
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
          requestId: values.requestId,
          interstate: !!values.interstate,
          exchange: values.exchange,
          split,
          paidBy: split ? undefined : values.paidBy || undefined,
          patient: values.patient || undefined,
          discountBps: pct(values.discount),
          inclusive: values.included,
        });
        if (values.exchange || values.requestId) clearExchange();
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
        <Heading
          title={ui("Sale recorded")}
          subtitle={bill.invoiceNumber || bill.reference}
        />
        <h2>{money(bill.totalMinor, bill.currency)}</h2>
        <div className="buttons mt-5">
          <Invoice sale={bill} />
          <button className="primary" onClick={() => setBill(null)}>
            {ui("New sale")}{" "}
          </button>
        </div>
      </div>
    );
  return (
    <>
      {values.requestId && (
        <section className="sheet padded">
          <h2>{ui("Prescription pickup")}</h2>
          {values.lines.map((x) => (
            <p key={x.medicine}>
              {data.drug(x.medicine)} × {x.quantity}
            </p>
          ))}
          {!chosen.length && (
            <p role="alert">
              {ui("Check available stock and prices before dispensing.")}{" "}
            </p>
          )}
          <a href="#staff/queue">{ui("Back to requests")}</a>
        </section>
      )}
      <div className="billJump">
        {[
          ["quick", "Quick sale"],
          ["pricing", "GST"],
          ["basket", "Current sale"],
        ].map(([id, name]) => (
          <button
            key={id}
            disabled={id === "pricing" && !chosen.length}
            onClick={() =>
              document.getElementById(id)?.scrollIntoView({ block: "start" })
            }
          >
            {ui(name)}
          </button>
        ))}
        <strong>{money(total)}</strong>
      </div>
      <div id="quick" />
      <Counter
        {...{ cart, values, update, set, rows, reference, setRef, blank }}
      />
      {values.exchange && (
        <p>
          {ui("Replacement for")} {values.original}
          {ui(". Settle the original refund separately.")}{" "}
          <button
            onClick={() => {
              clearExchange();
              set(blank);
            }}
          >
            {ui("Cancel exchange")}{" "}
          </button>
        </p>
      )}
      <BatchTools onAdd={(b) => change(b, cart[b._id] ?? 1)} />
      {chosen.length > 0 && (
        <div id="pricing">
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
        </div>
      )}
      {
        <>
          <Heading
            title={ui("Billing")}
            subtitle={ui(
              "Only priced medicines with available stock appear here.",
            )}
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
                        {data.meds.get(b.medicine)?.rack}{" "}
                        {data.meds.get(b.medicine)?.shelf} · {b.batchNumber}{" "}
                        {ui("· Expires")} {b.expiryDate}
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
              empty={ui(
                "Receive stock and set medicine prices to start billing.",
              )}
            />
            <div id="basket" className="sheet padded">
              <h2>
                <ShoppingCart /> {ui("Current sale")}{" "}
              </h2>
              {!chosen.length && (
                <p className="empty">
                  {ui("Choose a batch to add it to this sale.")}
                </p>
              )}
              {chosen.map((b, i) => (
                <div className="cartline" key={b._id}>
                  <b>{data.drug(b.medicine)}</b>
                  <small>
                    {ui("Batch")} {b.batchNumber} · {money(price(b))}{" "}
                    {ui("each")}{" "}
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
                    <button
                      aria-label={ui("Remove")}
                      onClick={() => change(b, null)}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
              ))}
              <div className="row my-5">
                <b>{ui("Total")}</b>
                <h2>{money(total)}</h2>
              </div>
              {chosen.length !== Object.keys(cart).length && (
                <button onClick={() => update({})}>
                  {ui("Stock changed. Clear cart")}{" "}
                </button>
              )}
              <button
                id="review"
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
                {ui("Review sale")}{" "}
              </button>
              <small className="mt-4">
                {ui(
                  "Check sales history before retrying a timed-out sale.",
                )}{" "}
              </small>
            </div>
          </div>
        </>
      }
    </>
  );
}
