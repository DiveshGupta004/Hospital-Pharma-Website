import { ui } from "../../services/labels";
import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
import DataTable from "../../components/admin/DataTable";
import { date } from "../../services/portal";
export default function Enquiries() {
  const { data, send } = usePortal(),
    [status, set] = useState("");
  const [busy, lock] = useState(false),
    [error, fail] = useState("");
  async function change(r) {
    lock(true);
    fail("");
    try {
      await send(
        "enquiries/" + r._id,
        { status: r.status === "new" ? "resolved" : "new" },
        "PATCH",
      );
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <Heading title={ui("Enquiries")} />
      {error && <p role="alert">{ui(error)}</p>}
      <DataTable
        rows={data.enquiries.filter((r) => !status || r.status === status)}
        search={(r) => r.name + " " + r.email + " " + r.message}
        columns={[
          ["Received", (r) => date(r.createdAt)],
          [
            "From",
            (r) => (
              <>
                {r.name}
                <small>{r.email}</small>
              </>
            ),
          ],
          ["Message", "message"],
          ["Status", "status"],
          [
            "Action",
            (r) => (
              <button disabled={busy} onClick={() => change(r)}>
                {ui(r.status === "new" ? "Resolve" : "Reopen")}
              </button>
            ),
          ],
        ]}
      >
        <select
          aria-label={ui("Enquiry status")}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">{ui("All enquiries")}</option>
          <option value="new">{ui("New")}</option>
          <option value="resolved">{ui("Resolved")}</option>
        </select>
      </DataTable>
    </>
  );
}
