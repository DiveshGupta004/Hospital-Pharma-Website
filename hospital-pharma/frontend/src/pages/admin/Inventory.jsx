import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
import Tabs from "../../components/common/Tabs";
import DataTable from "../../components/admin/DataTable";
import Purchases from "../../components/admin/Purchases";
import { date, today, label } from "../../services/portal";
export default function Inventory({ alerts }) {
  const { data, admin, send, open } = usePortal(),
    [tab, set] = useState(
      new Map([
        ["alerts", "Low stock"],
        ["upcoming", "Expiring soon"],
        ["expired", "Expired"],
      ]).get(alerts) || "Batches",
    );
  const a = data["inventory/alerts"],
    batches = data["inventory/batches"];
  function receive(purchase) {
    const fields = [
      [
        "medicineId",
        "Medicine",
        data.medicines.map((m) => [m._id, label(m) + " · " + m.manufacturer]),
      ],
      ["batchNumber", "Batch number"],
      ["expiryDate", "Expiry date", "date", false, { min: today() }],
      ["quantity", "Quantity", "number", false, { min: 1 }],
      ["costMinor", "Unit cost", "money", !purchase],
    ];
    if (purchase)
      fields.push(
        ["supplierId", "Supplier", data.suppliers.map((x) => [x._id, x.name])],
        ["reference", "Purchase reference"],
      );
    open({
      title: purchase ? "Record purchase" : "Add batch",
      fields,
      body: purchase
        ? "Select an active supplier. Receiving a purchase also creates its batch."
        : "Use Record purchase for supplier deliveries.",
      submit: async (d) => {
        await send(purchase ? "inventory/purchases" : "inventory/batches", d);
        set("Batches");
      },
    });
  }
  function adjust(b, dispose = false) {
    open({
      title: dispose ? "Dispose expired stock" : "Adjust stock",
      body:
        data.drug(b.medicine) +
        " · " +
        b.batchNumber +
        " · " +
        b.quantity +
        " units. " +
        (dispose
          ? "Record disposal of the entire balance only after physical disposal."
          : "Use a signed change, e.g. -2 removes two units."),
      fields: dispose
        ? [["reason", "Disposal reason"]]
        : [
            [
              "change",
              "Change in units",
              "number",
              false,
              { min: -b.quantity },
            ],
          ],
      danger: dispose,
      submit: (d) =>
        send(
          "inventory/batches/" + b._id + (dispose ? "/dispose" : "/stock"),
          d,
          dispose ? "POST" : "PATCH",
        ),
    });
  }
  const rows = {
    Batches: batches,
    Available: batches.filter((b) => b.status === "available"),
    "Expiring soon": a.upcoming,
    Expired: a.expired,
  };
  return (
    <>
      <Heading
        title="Inventory"
        subtitle="Expiry dates use UTC. Upcoming alerts cover the next 30 days."
      >
        <div className="buttons">
          <button onClick={() => receive(false)}>Add batch</button>
          <button className="primary" onClick={() => receive(true)}>
            Record purchase
          </button>
        </div>
      </Heading>
      <Tabs
        options={[
          "Batches",
          "Available",
          "Low stock",
          "Expiring soon",
          "Expired",
          "Movements",
          "Purchases",
        ]}
        value={tab}
        onChange={set}
      />
      {tab === "Purchases" ? (
        <Purchases />
      ) : tab === "Low stock" ? (
        <DataTable
          rows={a.low}
          columns={[
            ["Medicine", (r) => data.drug(r.id)],
            ["Available", "quantity"],
            ["Threshold", "threshold"],
          ]}
          empty="No low stock alerts."
        />
      ) : tab === "Movements" ? (
        <DataTable
          rows={data["inventory/movements"]}
          search={(r) => r.batchNumber + " " + data.drug(r.medicine)}
          columns={[
            ["Date", (r) => date(r.movement.at)],
            ["Medicine", (r) => data.drug(r.medicine)],
            ["Batch", "batchNumber"],
            ["Type", (r) => r.movement.kind],
            ["Change", (r) => r.movement.change],
            ["Reason", (r) => r.movement.reason],
          ]}
        />
      ) : (
        <DataTable
          key={tab}
          rows={rows[tab]}
          search={(b) => data.drug(b.medicine) + " " + b.batchNumber}
          columns={[
            ["Medicine", (b) => data.drug(b.medicine)],
            ["Batch", "batchNumber"],
            ["Expiry", "expiryDate"],
            ["Units", "quantity"],
            [
              "Status",
              (b) => (
                <span
                  className={
                    "badge " +
                    (b.expiryDate < today() || !b.quantity ? "bad" : "")
                  }
                >
                  {b.status || tab}
                </span>
              ),
            ],
            [
              "Action",
              (b) =>
                b.expiryDate < today() ? (
                  admin && b.quantity > 0 ? (
                    <button className="warn" onClick={() => adjust(b, true)}>
                      Dispose
                    </button>
                  ) : (
                    "—"
                  )
                ) : (
                  <button onClick={() => adjust(b)}>Adjust</button>
                ),
            ],
          ]}
        />
      )}
    </>
  );
}
