import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import { download } from "../../services/files";
import { date } from "../../services/portal";
import DataTable from "../../components/admin/DataTable";
export default function Queue() {
  const { data, token, send, open, notify } = usePortal();
  const [code, set] = useState("");
  function issue(r) {
    open({
      title: "Confirm in-person identity check",
      body:
        "Verify ID independently for " +
        r.patient.name +
        " (" +
        r.patient._id +
        "). Provide the code only to this patient.",
      submit: async () => set((await send("care/recovery/" + r._id, {})).code),
    });
  }
  function review(r, status) {
    open({
      title: status === "Approved" ? "Approve request?" : "Decline request?",
      body: "This updates the patient portal. It does not dispense medicines or authorize a sale.",
      submit: () => send("care/queue/" + r._id, { status }, "PATCH"),
    });
  }
  return (
    <>
      <h1>Patient requests</h1>
      <p>
        Verify identity and clinical eligibility separately before dispensing.
      </p>
      {code && (
        <div className="sheet padded">
          Private one-time code · expires in 15 minutes{" "}
          <code style={{ overflowWrap: "anywhere" }}>{code}</code>
          <button onClick={() => set("")}>Dismiss</button>
        </div>
      )}
      <DataTable
        rows={data["care/queue"]}
        empty="No patient requests yet."
        search={(r) => r.patient?.name + " " + r.status + " " + r.kind}
        columns={[
          [
            "Patient",
            (r) => (
              <>
                {r.patient?.name || "Patient unavailable"}
                <small>{r.patient?._id}</small>
              </>
            ),
          ],
          [
            "Received",
            (r) =>
              Number.isFinite(Date.parse(r.createdAt))
                ? date(r.createdAt)
                : "—",
          ],
          [
            "Request",
            (r) =>
              r.kind === "Account recovery" ? (
                r.kind
              ) : r.kind === "Refill" ? (
                r.note
              ) : (
                <button
                  onClick={() =>
                    download(
                      "care/queue/" + r._id,
                      "prescription.jpg",
                      token,
                    ).catch((e) => notify(e.message))
                  }
                >
                  View prescription
                </button>
              ),
          ],
          ["Status", "status"],
          [
            "Decision",
            (r) =>
              !r.patient?._id || !r._id ? (
                "Check patient record"
              ) : r.status === "Pending" ? (
                r.kind === "Account recovery" ? (
                  <button onClick={() => issue(r)}>Issue private code</button>
                ) : (
                  <div className="buttons">
                    <button onClick={() => review(r, "Approved")}>
                      Approve
                    </button>
                    <button onClick={() => review(r, "Declined")}>
                      Decline
                    </button>
                  </div>
                )
              ) : (
                "Reviewed"
              ),
          ],
        ]}
      />
    </>
  );
}
