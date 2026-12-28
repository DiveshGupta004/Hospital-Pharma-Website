import { Customers } from "../../pharmaPlus/Directory.jsx";
import { ui } from "../../services/labels";
import { replaceSale } from "../../services/exchange";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
import Invoice from "../../components/admin/Invoice";
import DataTable from "../../components/admin/DataTable";
import { money, date, ref, net } from "../../services/portal";
export default function Sales() {
  const { data, admin, can, open, send } = usePortal();
  function due(s) {
    return net(s) - (s.payments || []).reduce((n, p) => n + p.amountMinor, 0);
  }
  function settle(s) {
    const reference = ref();
    open({
      title: due(s) > 0 ? "Record payment" : "Record refund paid",
      body:
        ui("Outstanding balance") + " · " + money(Math.abs(due(s)), s.currency),
      fields: [
        ...(due(s) > 0
          ? [
              [
                "amountMinor",
                "Amount · blank for full balance",
                "money",
                true,
                { min: 0.01, max: due(s) / 100 },
              ],
            ]
          : []),
        ["method", "Method", ["Cash", "Card", "UPI"].map((x) => [x, x])],
      ],
      submit: (d) => send("sales/" + s._id + "/payments", { ...d, reference }),
    });
  }
  function details(s) {
    open({
      title: "Sale details",
      body: (
        <>
          <strong>{s.invoiceNumber || s.reference}</strong>
          {s.items.map((i) => (
            <p key={i.batch}>
              {i.name} · {i.batchNumber} · {i.quantity} ×{" "}
              {money(i.priceMinor, s.currency)} · {i.returned}{" "}
              {ui("returned")}{" "}
            </p>
          ))}
          {s.refunds.map((r) => (
            <p key={r.reference}>
              {date(r.at)} · {r.reason} · −{money(r.amountMinor, s.currency)}
            </p>
          ))}
          {s.payments?.map((p) => (
            <p key={p._id}>
              {date(p.at)} · {ui(p.method)} · {money(p.amountMinor, s.currency)}
            </p>
          ))}
          <h3>
            {ui("Net")} {money(net(s), s.currency)}
          </h3>
        </>
      ),
    });
  }
  function refund(s) {
    const reference = ref();
    const choices = s.items
      .filter((i) => i.quantity > i.returned)
      .map((i) => [
        i.batch,
        i.name +
          " · " +
          i.batchNumber +
          " · " +
          (i.quantity - i.returned) +
          " remaining",
      ]);
    open({
      title: "Record return",
      body: "Returned units stay outside sellable stock. Handle payment refunds separately.",
      action: "Record return",
      fields: [
        ["batchId", "Batch", choices],
        ["quantity", "Quantity", "number", false, { min: 1 }],
        ["reason", "Reason"],
      ],
      submit: (payload) =>
        send("sales/" + s._id + "/returns", { ...payload, reference }),
    });
  }
  return (
    <>
      {" "}
      <Customers />
      <Heading title={ui("Sales history")}>
        {can("billing") && (
          <a className="primary" href="#staff/billing">
            {ui("New sale")}{" "}
          </a>
        )}
      </Heading>
      <DataTable
        rows={data.sales}
        search={(s) =>
          (s.invoiceNumber || "") +
          " " +
          s.reference +
          " " +
          (s.patient || "") +
          " " +
          s.items.map((i) => i.name + " " + i.batchNumber).join(" ")
        }
        columns={[
          [
            "Invoice",
            (s) => (
              <>
                <button onClick={() => details(s)}>
                  {s.invoiceNumber || s.reference}
                </button>
                <small>{s.patient}</small>
              </>
            ),
          ],
          ["Date", (s) => date(s.createdAt), "createdAt"],
          ["Gross", (s) => money(s.totalMinor, s.currency), "totalMinor"],
          [
            "Payment",
            (s) =>
              !can("billing") ? (
                money(due(s), s.currency)
              ) : due(s) ? (
                <button onClick={() => settle(s)}>
                  {ui(due(s) > 0 ? "Collect " : "Refund ")}
                  {money(Math.abs(due(s)), s.currency)}
                </button>
              ) : (
                "Settled"
              ),
          ],
          ["Net", (s) => money(net(s), s.currency)],
          [
            "Actions",
            (s) => (
              <div className="buttons">
                <Invoice sale={s} />
                {s.exchangeFor && (
                  <small>
                    {ui("Replacement for")} {s.exchangeFor}
                  </small>
                )}
                {admin &&
                  s.currency === "INR" &&
                  s.refunds.map((r, i) =>
                    r.replacement ? (
                      <small key={i}>
                        {ui("Return")} {i + 1} {ui("exchanged")}
                      </small>
                    ) : (
                      <button key={i} onClick={() => replaceSale(s, r)}>
                        {ui("Exchange return")} {i + 1}
                      </button>
                    ),
                  )}
                {admin && s.items.some((i) => i.quantity > i.returned) && (
                  <button onClick={() => refund(s)}>{ui("Return")}</button>
                )}
              </div>
            ),
          ],
        ]}
      />
    </>
  );
}
