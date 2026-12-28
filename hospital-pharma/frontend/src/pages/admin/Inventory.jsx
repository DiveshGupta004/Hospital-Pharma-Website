import { Recall, Settlement } from "../../pharmaPlus/Directory.jsx";
import { ui } from "../../services/labels";
import { Label } from "../../pharmaPlus/Print";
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
  const [before, cutoff] = useState(""),
    [vendor, choose] = useState("");
  const a = data["inventory/alerts"],
    batches = data["inventory/batches"];
  function returnStock(b) {
    open({
      title: "Return to supplier",
      body:
        data.drug(b.medicine) +
        " · " +
        b.batchNumber +
        " · " +
        (data.suppliers.find((s) => s._id === b.supplier)?.name || b.supplier) +
        " · " +
        ui("Confirm dispatch. Record supplier credit in Movements."),
      fields: [
        ["quantity", "Units", "number", false, { min: 1, max: b.quantity }],
        ["reference", "Return reference"],
        ["reason", "Reason"],
      ],
      danger: true,
      action: "Record return",
      submit: (d) => send("inventory/batches/" + b._id + "/return", d),
    });
  }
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
    Recalled: batches.filter((b) => b.recalled),
    Available: batches.filter((b) => b.status === "available"),
    "Expiring soon": a.upcoming,
    Expired: a.expired,
  };
  return (
    <>
      <Heading
        title={ui("Inventory")}
        subtitle={ui(
          "Expiry dates use UTC. Upcoming alerts cover the next 30 days.",
        )}
      >
        <div className="buttons">
          <button onClick={() => receive(false)}>{ui("Add batch")}</button>
          <button className="primary" onClick={() => receive(true)}>
            {ui("Record purchase")}{" "}
          </button>
        </div>
      </Heading>
      {["Batches", "Available"].includes(tab) && (
        <div className="sheet tools padded">
          <label>
            {ui("Expires through")}
            <input
              type="date"
              value={before}
              onChange={(e) => cutoff(e.target.value)}
            />
          </label>
          <label>
            {ui("Supplier")}
            <select value={vendor} onChange={(e) => choose(e.target.value)}>
              <option value="">{ui("All")}</option>
              {data.suppliers.map((s) => (
                <option value={s._id} key={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              choose("");
              cutoff("");
            }}
          >
            {ui("Clear filters")}
          </button>
        </div>
      )}
      <Tabs
        options={[
          "Batches",
          "Available",
          "Low stock",
          "Recalled",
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
          empty={ui("No low stock alerts.")}
        />
      ) : tab === "Movements" ? (
        <DataTable
          rows={data["inventory/movements"]}
          search={(r) => r.batchNumber + " " + data.drug(r.medicine)}
          columns={[
            ["Date", (r) => date(r.movement.at)],
            ["Medicine", (r) => data.drug(r.medicine)],
            ["Batch", "batchNumber"],
            ["Type", (r) => ui(r.movement.kind)],
            ["Change", (r) => r.movement.change],
            ["Settlement", (r) => <Settlement row={r} />],
            [
              "Reason",
              (r) =>
                [r.movement.reference, r.movement.reason]
                  .filter(Boolean)
                  .join(" "),
            ],
          ]}
        />
      ) : (
        <DataTable
          key={tab}
          rows={
            ["Batches", "Available"].includes(tab)
              ? rows[tab].filter(
                  (b) =>
                    (!before || b.expiryDate <= before) &&
                    (!vendor || b.supplier === vendor),
                )
              : rows[tab]
          }
          search={(b) =>
            [
              data.drug(b.medicine),
              b.batchNumber,
              b.expiryDate,
              data.meds.get(b.medicine)?.rack,
              data.meds.get(b.medicine)?.shelf,
            ].join(" ")
          }
          columns={[
            ["Medicine", (b) => data.drug(b.medicine)],
            ["Batch", "batchNumber"],
            [
              "Location",
              (b) =>
                [
                  data.meds.get(b.medicine)?.rack,
                  data.meds.get(b.medicine)?.shelf,
                ]
                  .filter(Boolean)
                  .join(" / ") || "—",
            ],
            ["Expiry", "expiryDate"],
            [
              "Supplier return",
              (b) =>
                b.supplier && b.quantity > 0 ? (
                  <button onClick={() => returnStock(b)}>
                    {ui("Return to supplier")}{" "}
                  </button>
                ) : (
                  "—"
                ),
            ],
            ["Units", "quantity"],
            ["Recall", (b) => <Recall batch={b} />],
            [
              "Status",
              (b) => (
                <span
                  className={
                    "badge " +
                    (b.expiryDate < today() || !b.quantity ? "bad" : "")
                  }
                >
                  {ui(b.status || tab)}
                </span>
              ),
            ],
            [
              "Action",
              (b) =>
                b.expiryDate < today() ? (
                  admin && b.quantity > 0 ? (
                    <button className="warn" onClick={() => adjust(b, true)}>
                      {ui("Dispose")}{" "}
                    </button>
                  ) : (
                    "—"
                  )
                ) : (
                  <>
                    {data.meds.has(b.medicine) && (
                      <Label batch={b} medicine={data.meds.get(b.medicine)} />
                    )}
                    {!b.recalled && (
                      <button onClick={() => adjust(b)}>{ui("Adjust")}</button>
                    )}
                  </>
                ),
            ],
          ]}
        />
      )}
    </>
  );
}
