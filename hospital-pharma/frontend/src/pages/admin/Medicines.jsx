import { Makers } from "../../pharmaPlus/Directory.jsx";
import { ui } from "../../services/labels";
import { upload } from "../../services/files";
import { useState } from "react";
import { Plus, Pill } from "lucide-react";
import Heading from "../../components/admin/Heading";
import DataTable from "../../components/admin/DataTable";
import { money, label } from "../../services/portal";
import { usePortal } from "../../context/PortalContext";
const fields = [
  ["name", "Medicine name"],
  ["strength", "Strength"],
  ["form", "Form"],
  ["manufacturer", "Manufacturer", "text", false, { list: "makers" }],
  ["category", "Category", "text", true],
  ["priceMinor", "Selling price", "money"],
  ["rack", "Rack", "text", true, { maxLength: 40 }],
  ["shelf", "Shelf", "text", true, { maxLength: 40 }],
  [
    "hsn",
    "HSN code",
    "text",
    true,
    { pattern: "[0-9]{4}([0-9]{2}){0,2}", title: "4, 6 or 8 digits" },
  ],
  ["lowStock", "Minimum units", "number", true, { min: 0 }],
  ["imageUrl", "Image URL (HTTPS)", "url", true, { pattern: "https://.*" }],
  ["description", "Description", "textarea", true],
];
export default function Medicines() {
  const {
    data: { medicines },
    token,
    refresh,
    notify,
    admin,
    open,
    confirm,
    send,
  } = usePortal();
  const [category, filter] = useState("");
  function edit(row) {
    open({
      title: row ? "Edit medicine" : "Add medicine",
      fields,
      initial: row
        ? {
            ...row,
            imageUrl: row.imageUrl?.startsWith("/") ? "" : row.imageUrl,
          }
        : { lowStock: 10 },
      submit: (values) =>
        row
          ? send("medicines/" + row._id, values, "PUT")
          : send("medicines", values),
    });
  }
  return (
    <>
      {" "}
      <Makers />
      <Heading
        title={ui("Medicines")}
        subtitle={ui("Manage the public medicine catalog.")}
      >
        <button className="primary" onClick={() => edit()}>
          <Plus />
          {ui("Add medicine")}{" "}
        </button>
      </Heading>
      <DataTable
        rows={medicines.filter((m) => !category || m.category === category)}
        search={(m) =>
          [label(m), m.manufacturer, m.rack, m.shelf, m.hsn].join(" ")
        }
        columns={[
          [
            "Medicine",
            (m) => (
              <div className="identity">
                {m.imageUrl ? (
                  <img src={m.imageUrl} alt="" referrerPolicy="no-referrer" />
                ) : (
                  <i>
                    <Pill />
                  </i>
                )}
                <div>
                  {m.name}
                  <small>
                    {m.strength} · {m.form}
                  </small>
                </div>
              </div>
            ),
            "name",
          ],
          [
            "Location",
            (m) => [m.rack, m.shelf].filter(Boolean).join(" / ") || "—",
          ],
          ["HSN", "hsn"],
          ["Minimum", "lowStock"],
          ["Category", "category"],
          ["Manufacturer", "manufacturer"],
          [
            "Price",
            (m) => (m.priceMinor ? money(m.priceMinor) : ui("Unpriced")),
            "priceMinor",
          ],
          [
            "Actions",
            (m) => (
              <div className="buttons">
                <button onClick={() => edit(m)}>{ui("Edit")}</button>
                <label className="cursor-pointer">
                  {ui("Upload photo")}{" "}
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const el = e.target;
                      try {
                        await upload("care/photo/" + m._id, el.files[0], token);
                        refresh();
                        notify("Photo saved");
                      } catch (err) {
                        notify(err.message);
                      } finally {
                        el.value = "";
                      }
                    }}
                  />
                </label>
                {admin && (
                  <button
                    className="warn"
                    onClick={() =>
                      confirm(
                        "Archive medicine?",
                        label(m) +
                          " will no longer be listed or available for new sales. Check remaining stock first.",
                        () => send("medicines/" + m._id, undefined, "DELETE"),
                        "Archive",
                      )
                    }
                  >
                    {ui("Archive")}{" "}
                  </button>
                )}
              </div>
            ),
          ],
        ]}
      >
        <select
          aria-label={ui("Category")}
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">{ui("All categories")}</option>
          {[...new Set(medicines.map((m) => m.category).filter(Boolean))].map(
            (c) => (
              <option key={c}>{c}</option>
            ),
          )}
        </select>
      </DataTable>
    </>
  );
}
