import { ui } from "../../services/labels";
import { download } from "../../services/files";
import { usePortal } from "../../context/PortalContext";
import { useAuth } from "../../context/AuthContext";
import { date, today, money, label } from "../../services/portal";
import DataTable from "../../components/admin/DataTable";
export default function Operations() {
  const { data, admin, token, notify, open, send } = usePortal();
  const { session } = useAuth();
  const shifts = data["work/shifts"],
    active = shifts.some((s) => s.open === session.staff.id);
  function balance(o) {
    if (![o.quantity, o.costMinor, o.paidMinor].every(Number.isSafeInteger))
      return null;
    return o.quantity * o.costMinor - o.paidMinor;
  }
  function clock() {
    open({
      title: active ? "End this shift?" : "Start a shift?",
      submit: () => send("work/shifts", { start: !active }),
    });
  }
  function create() {
    open({
      title: "New purchase order",
      fields: [
        ["reference", "Order reference"],
        ["supplier", "Supplier", data.suppliers.map((s) => [s._id, s.name])],
        ["medicine", "Medicine", data.medicines.map((m) => [m._id, label(m)])],
        ["quantity", "Units", "number", false, { min: 1 }],
        ["costMinor", "Unit cost", "money"],
      ],
      submit: (d) => send("work/orders", d),
    });
  }
  function receive(o) {
    open({
      title: "Receive " + o.reference,
      body: "This creates one stock batch for the full order. Do not record it again in Inventory.",
      fields: [
        ["batchNumber", "Batch number"],
        ["expiryDate", "Expiry", "date", false, { min: today() }],
      ],
      submit: (d) => send("work/orders/" + o._id + "/receive", d),
    });
  }
  function pay(o) {
    open({
      title: "Record supplier payment",
      body: "Record a payment already made outside the app.",
      fields: [
        ["reference", "Payment reference"],
        ["amount", "Amount", "money"],
      ],
      submit: (d) => send("work/orders/" + o._id + "/pay", d),
    });
  }
  return (
    <>
      <div className="row mb-5">
        <h1>{ui("Attendance")}</h1>
        <button className="primary" onClick={clock}>
          {ui(active ? "Clock out" : "Clock in")}
        </button>
      </div>
      <DataTable
        rows={shifts}
        empty={ui("No shifts yet. Clock in to start your first shift.")}
        columns={[
          ["Staff", (s) => s.staff?.email],
          [
            "Start",
            (s) =>
              Number.isFinite(Date.parse(s.start))
                ? new Date(s.start).toLocaleString()
                : "—",
          ],
          [
            "End",
            (s) => (s.end ? new Date(s.end).toLocaleString() : "Working"),
          ],
        ]}
      />
      {admin && (
        <>
          <div className="row my-5">
            <h2>{ui("Purchase orders")}</h2>
            <button className="primary" onClick={create}>
              {ui("New order")}{" "}
            </button>
          </div>
          <DataTable
            rows={data["work/orders"]}
            empty={ui("No purchase orders yet.")}
            search={(o) => o.reference + " " + data.drug(o.medicine)}
            columns={[
              [
                "Reference",
                (o) => (
                  <>
                    {o.reference}
                    <button
                      onClick={() =>
                        download(
                          "work/orders/" + o._id + "/pdf",
                          "purchase-order.pdf",
                          token,
                        ).catch((e) => notify(e.message))
                      }
                    >
                      {ui("Order PDF")}{" "}
                    </button>
                    <small>
                      {data.suppliers.find((s) => s._id === o.supplier)?.name ||
                        "Archived supplier"}
                    </small>
                  </>
                ),
              ],
              [
                "Item",
                (o) => data.drug(o.medicine) + " × " + (o.quantity ?? "—"),
              ],
              ["Status", "status"],
              [
                "Balance",
                (o) =>
                  balance(o) === null ? "Unavailable" : money(balance(o)),
              ],
              [
                "History",
                (o) =>
                  Array.isArray(o.payments) && o.payments.length
                    ? o.payments.filter(Boolean).map((p) => (
                        <small key={p._id}>
                          {p.credit && ui("Credit applied")} {date(p.at)} ·{" "}
                          {p.reference} · {money(p.amount)}
                        </small>
                      ))
                    : "—",
              ],
              [
                "Action",
                (o) =>
                  !o.medicine || !o.supplier || !o._id ? (
                    "Incomplete order"
                  ) : o.status === "Ordered" ? (
                    <button onClick={() => receive(o)}>{ui("Receive")}</button>
                  ) : balance(o) === null ? (
                    "Check balance"
                  ) : balance(o) > 0 ? (
                    <button onClick={() => pay(o)}>{ui("Pay supplier")}</button>
                  ) : (
                    "Paid"
                  ),
              ],
            ]}
          />
        </>
      )}
    </>
  );
}
