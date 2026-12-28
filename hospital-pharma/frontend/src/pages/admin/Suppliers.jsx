import { ui } from "../../services/labels";
import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
import DataTable from "../../components/admin/DataTable";
import Tabs from "../../components/common/Tabs";
import Purchases from "../../components/admin/Purchases";
const fields = [
  ["name", "Supplier name"],
  ["phone", "Phone", "tel", true],
  ["email", "Email", "email", true],
  ["address", "Address", "textarea", true],
];
export default function Suppliers() {
  const { data, send, open, confirm } = usePortal(),
    [tab, set] = useState("Suppliers");
  function edit(row) {
    open({
      title: row ? "Edit supplier" : "Add supplier",
      fields,
      initial: row,
      submit: (d) =>
        row ? send("suppliers/" + row._id, d, "PUT") : send("suppliers", d),
    });
  }
  return (
    <>
      <Heading title={ui("Suppliers")}>
        <button className="primary" onClick={() => edit()}>
          {ui("Add supplier")}{" "}
        </button>
      </Heading>
      <Tabs
        options={["Suppliers", "Purchase history"]}
        value={tab}
        onChange={set}
      />
      {tab === "Suppliers" ? (
        <DataTable
          rows={data.suppliers}
          search={(r) => r.name + " " + r.email}
          columns={[
            ["Name", "name"],
            ["Phone", "phone"],
            ["Email", "email"],
            ["Address", "address"],
            [
              "Actions",
              (r) => (
                <div className="buttons">
                  <button onClick={() => edit(r)}>{ui("Edit")}</button>
                  <button
                    className="warn"
                    onClick={() =>
                      confirm(
                        "Archive supplier?",
                        r.name,
                        () => send("suppliers/" + r._id, undefined, "DELETE"),
                        "Archive",
                      )
                    }
                  >
                    {ui("Archive")}{" "}
                  </button>
                </div>
              ),
            ],
          ]}
        />
      ) : (
        <Purchases />
      )}
    </>
  );
}
