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
  ["manufacturer", "Manufacturer"],
  ["category", "Category", "text", true],
  ["priceMinor", "Selling price", "money"],
  ["lowStock", "New alert threshold", "number", true, { min: 0 }],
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
      <Heading title="Medicines" subtitle="Manage the public medicine catalog.">
        <button className="primary" onClick={() => edit()}>
          <Plus />
          Add medicine
        </button>
      </Heading>
      <DataTable
        rows={medicines.filter((m) => !category || m.category === category)}
        search={(m) => label(m) + " " + m.manufacturer}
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
          ],
          ["Category", "category"],
          ["Manufacturer", "manufacturer"],
          ["Price", (m) => (m.priceMinor ? money(m.priceMinor) : "Unpriced")],
          [
            "Actions",
            (m) => (
              <div className="buttons">
                <button onClick={() => edit(m)}>Edit</button>
                <label className="cursor-pointer">
                  Upload photo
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
                    Archive
                  </button>
                )}
              </div>
            ),
          ],
        ]}
      >
        <select
          aria-label="Category"
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All categories</option>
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
