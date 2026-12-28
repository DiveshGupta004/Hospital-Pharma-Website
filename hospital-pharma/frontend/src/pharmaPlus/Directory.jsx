import { useState } from "react";
import { usePortal } from "../context/PortalContext";
import { ui } from "../services/labels";
import { all, date, money, net } from "../services/portal";
import { outstanding } from "../services/dispensing";
import { exportBook } from "./excel";
import SearchSelect from "../components/common/SearchSelect";
import DataTable from "../components/admin/DataTable";

export function Makers() {
  const { data, admin, open, send } = usePortal();
  const makers = data["pharmacy/makers"];
  const names = new Set(makers.map((m) => m.name));
  const missing = [...new Set(data.medicines.map((m) => m.manufacturer))]
    .filter((n) => n && !names.has(n))
    .map((name) => ({ name, _id: "new-" + name, unregistered: true }));
  function edit(m = {}) {
    const id = !m.unregistered && m._id;
    open({
      title: "Manufacturer",
      fields: [
        ["name", "Name", "text", false, { maxLength: 120 }],
        ["contact", "Contact", "text", true],
        [
          "state",
          "Status",
          [
            ["yes", ui("Active")],
            ["no", ui("Inactive")],
          ],
        ],
      ],
      initial: { ...m, state: m.active === false ? "no" : "yes" },
      submit: ({ state, ...d }) =>
        send(
          "pharmacy/makers" + (id ? "/" + id : ""),
          { ...d, active: state === "yes" },
          id ? "PUT" : "POST",
        ),
    });
  }
  return (
    <>
      <datalist id="makers">
        {makers
          .filter((m) => m.active)
          .map((m) => (
            <option key={m._id} value={m.name} />
          ))}
      </datalist>
      <details className="sheet padded plus">
        <summary>{ui("Manufacturers")}</summary>
        {admin && (
          <button onClick={() => edit()}>{ui("Add manufacturer")}</button>
        )}
        <DataTable
          rows={[...makers, ...missing]}
          search={(m) => m.name + " " + (m.contact || "")}
          columns={[
            ["Name", "name"],
            ["Contact", "contact"],
            [
              "Status",
              (m) =>
                ui(
                  m.unregistered
                    ? "Unlisted"
                    : m.active
                      ? "Active"
                      : "Inactive",
                ),
            ],
            [
              "Action",
              (m) =>
                admin && (
                  <button onClick={() => edit(m)}>
                    {ui(m.unregistered ? "Add" : "Edit")}
                  </button>
                ),
            ],
          ]}
        />
      </details>
    </>
  );
}

export function Series() {
  const { data, open, send } = usePortal();
  const s = data["pharmacy/series"];
  return (
    <section className="sheet padded plus">
      <button
        onClick={() =>
          open({
            title: "Invoice settings",
            body: "Changes apply to future invoices. The sequence continues across prefix changes.",
            initial: s,
            fields: [
              [
                "prefix",
                "Invoice prefix",
                "text",
                false,
                { pattern: "[a-zA-Z0-9\\-]{1,10}" },
              ],
              [
                "gstin",
                "GSTIN",
                "text",
                true,
                { maxLength: 15, minLength: 15 },
              ],
              ["licence", "Drug licence", "text", true, { maxLength: 80 }],
            ],
            submit: (d) =>
              send("pharmacy/series", { gstin: "", licence: "", ...d }, "PUT"),
          })
        }
      >
        {ui("Invoice settings")}
      </button>{" "}
      {ui("Next invoice")} · {s.prefix}-{String(s.last + 1).padStart(5, "0")}
    </section>
  );
}

export function Recall({ batch: b }) {
  const { admin, token, open, send, notify } = usePortal();
  if (!b._id || !b.batchNumber) return null;
  const title = b.recalled ? "Release batch" : "Recall batch";
  async function affected() {
    try {
      const rows = await all("pharmacy/recalls/" + b._id + "/sales", token);
      open({
        title: "Affected invoices",
        body: (
          <>
            {rows.length
              ? rows.map((s) => (
                  <p key={s._id}>
                    {date(s.createdAt)} · {s.invoiceNumber || s.reference} ·{" "}
                    {s.patient || ui("Walk-in")}
                  </p>
                ))
              : ui("No matches")}
          </>
        ),
      });
    } catch (e) {
      notify(e.message);
    }
  }
  return (
    <>
      {b.recalled && <p>{b.recallReason}</p>}
      {(!b.recalled || admin) && (
        <button
          onClick={() =>
            open({
              title,
              body: b.batchNumber,
              fields: [["reason", "Reason"]],
              danger: true,
              submit: (d) =>
                send("pharmacy/recalls/" + b._id, {
                  ...d,
                  recall: !b.recalled,
                }),
            })
          }
        >
          {ui(title)}
        </button>
      )}
      {admin && b.recalled && (
        <button onClick={affected}>{ui("Affected invoices")}</button>
      )}
    </>
  );
}
export function Settlement({ row }) {
  const { data, admin, open, send } = usePortal();
  const m = row.movement,
    s = m.settlement;
  if (m.kind !== "supplier return") return null;
  if (s)
    return (
      <>
        {ui(s.order ? "Credit applied" : "Supplier refund")} ·{" "}
        {money(s.amountMinor)} · {s.reference} · {date(s.at)}
      </>
    );
  const b = data["inventory/batches"].find((x) => x._id === row.batchId);
  if (!admin || !b?.supplier) return ui("Pending");
  const options = data["work/orders"]
    .filter(
      (o) =>
        o.supplier === b.supplier &&
        o.status === "Received" &&
        o.quantity * o.costMinor > o.paidMinor,
    )
    .map((o) => [
      o._id,
      o.reference + " · " + money(o.quantity * o.costMinor - o.paidMinor),
    ]);
  return (
    <button
      onClick={() =>
        open({
          title: "Settle return",
          body: (
            <>
              {b.batchNumber} · {m.reference}
              <p>
                {ui(
                  "Record the full agreed credit once. Leave order blank for a supplier refund.",
                )}
              </p>
            </>
          ),
          fields: [
            [
              "order",
              "Purchase order",
              [["refund", ui("Supplier refund")], ...options],
              true,
            ],
            ["reference", "Reference"],
            ["amountMinor", "Amount", "money", false, { min: 0.01 }],
          ],
          initial: {
            amountMinor: b.costMinor ? -m.change * b.costMinor : undefined,
          },
          submit: (d) =>
            send("pharmacy/settle/" + b._id, {
              ...d,
              order: d.order === "refund" ? undefined : d.order,
              movement: m._id,
            }),
        })
      }
    >
      {ui("Settle return")}
    </button>
  );
}
export function Customers() {
  const { admin, data, open, send, notify } = usePortal();
  const [id, pick] = useState("");
  if (!admin) return null;
  const customers = data["pharmacy/customers"],
    c = customers.find((x) => x._id === id);
  const sales = data.sales.filter(
    (s) => s.patient === id && s.currency === "INR",
  );
  const number = (s) => s.invoiceNumber || s.reference;
  const due = sales.reduce((a, s) => a + Math.max(0, outstanding(s)), 0);
  function download() {
    const info = [c.name, id, "INR", new Date().toISOString()];
    exportBook({
      Outstanding: [
        info,
        ["Total due INR", due / 100],
        ["Date", "Invoice", "Net INR", "Balance INR"],
        ...sales
          .filter(outstanding)
          .map((s) => [
            s.createdAt.slice(0, 10),
            number(s),
            net(s) / 100,
            outstanding(s) / 100,
          ]),
      ],
      Payments: [
        info,
        ["Date", "Invoice", "Method", "Reference", "INR"],
        ...sales.flatMap((s) =>
          (s.payments || []).map((p) => [
            p.at,
            number(s),
            p.method,
            p.reference || "",
            p.amountMinor / 100,
          ]),
        ),
      ],
    }).catch((e) => notify(e.message));
  }
  return (
    <details className="sheet padded plus">
      <summary>{ui("Customer credit and payments")}</summary>
      <SearchSelect
        value={id}
        onChange={(e) => pick(e.target.value)}
        aria-label={ui("Customer")}
      >
        <option value="">{ui("Select…")}</option>
        {customers.map((x) => (
          <option key={x._id} value={x._id}>
            {x.name} · {x._id}
          </option>
        ))}
      </SearchSelect>
      {c && (
        <>
          <p>
            {ui("Outstanding balance")} · {money(due)} · {ui("Credit limit")} ·{" "}
            {c.creditLimit == null ? ui("Unlimited") : money(c.creditLimit)}
          </p>
          <button
            onClick={() =>
              open({
                title: "Credit limit",
                initial: c,
                body: "Leave blank for unlimited credit. Enter zero to require payment.",
                fields: [["creditLimit", "Credit limit", "money", true]],
                submit: (d) =>
                  send(
                    "pharmacy/customers/" + id,
                    { creditLimit: d.creditLimit ?? null },
                    "PATCH",
                  ),
              })
            }
          >
            {ui("Edit")}
          </button>
          <button onClick={download}>{ui("Download statement")}</button>
          <DataTable
            rows={sales}
            search={number}
            columns={[
              ["Date", (s) => date(s.createdAt)],
              ["Invoice", number],
              ["Outstanding balance", (s) => money(outstanding(s))],
              [
                "Payment history",
                (s) =>
                  (s.payments || []).map((p, i) => (
                    <p key={i}>
                      {date(p.at)} · {ui(p.method)} · {money(p.amountMinor)} ·{" "}
                      {p.reference}
                    </p>
                  )),
              ],
            ]}
          />
        </>
      )}
    </details>
  );
}
