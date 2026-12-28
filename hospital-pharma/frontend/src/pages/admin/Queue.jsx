import { ui } from "../../services/labels";
import Prepare from "../../components/admin/Prepare";
import { allocate } from "../../services/dispensing";
import { startRequest } from "../../services/exchange";
import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import { download } from "../../services/files";
import { date } from "../../services/portal";
import DataTable from "../../components/admin/DataTable";
export default function Queue() {
  const { data, token, can, send, open, notify } = usePortal();
  const [history, filter] = useState(false);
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
  function prepare(r) {
    let lines = [];
    open({
      title: "Prepare pickup",
      body: (
        <Prepare
          medicines={data.medicines}
          onChange={(next) => {
            lines = next;
          }}
        />
      ),
      action: "Mark ready",
      submit: async () => {
        if (!lines.length || lines.some((l) => !l.medicine))
          throw Error("Select each medicine.");
        const items = lines.map((l) => ({
          ...l,
          quantity: Number(l.quantity),
        }));
        allocate(data["inventory/batches"], items);
        await send("care/queue/" + r._id + "/ready", { lines: items });
      },
    });
  }
  function review(r, status) {
    open({
      title: status === "Approved" ? "Approve request?" : "Decline request?",
      body: "This updates the patient portal. It does not dispense medicines or authorize a sale.",
      fields:
        status === "Declined"
          ? [
              [
                "reason",
                "Reason for patient",
                "textarea",
                false,
                { maxLength: 400 },
              ],
            ]
          : [],
      submit: (values) =>
        send("care/queue/" + r._id, { status, ...values }, "PATCH"),
    });
  }
  return (
    <>
      <h1>{ui("Patient requests")}</h1>
      <p>
        {ui(
          "Verify identity and clinical eligibility separately before dispensing.",
        )}{" "}
      </p>
      {code && (
        <div className="sheet padded">
          {ui("Private one-time code · expires in 15 minutes")}{" "}
          <code style={{ overflowWrap: "anywhere" }}>{code}</code>
          <button onClick={() => set("")}>{ui("Dismiss")}</button>
        </div>
      )}
      <button aria-pressed={history} onClick={() => filter(!history)}>
        {ui(history ? "All requests" : "Cancellations and rejections")}
      </button>
      <DataTable
        rows={data["care/queue"].filter(
          (r) => !history || ["Declined", "Cancelled"].includes(r.status),
        )}
        empty={ui("No patient requests yet.")}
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
                  {ui("View prescription")}{" "}
                </button>
              ),
          ],
          [
            "Status",
            (r) => (
              <>
                {ui(r.status)}
                {r.reason && (
                  <p>
                    {date(r.cancelledAt || r.reviewedAt)} ·{" "}
                    {ui(r.cancelledBy || "Pharmacy")} ·{" "}
                    {r.cancelledById || r.reviewer} · {r.reason}
                  </p>
                )}
                {["Prescription", "Refill"].includes(r.kind) &&
                  ["Pending", "Approved", "Ready for pickup"].includes(
                    r.status,
                  ) && (
                    <button
                      onClick={() =>
                        open({
                          title: "Cancel request",
                          danger: true,
                          fields: [["reason", "Reason"]],
                          submit: (d) =>
                            send("care/queue/" + r._id + "/cancel", d),
                        })
                      }
                    >
                      {ui("Cancel request")}
                    </button>
                  )}
              </>
            ),
          ],
          [
            "Decision",
            (r) =>
              !r.patient?._id || !r._id ? (
                ui("Check patient record")
              ) : r.status === "Pending" ? (
                r.kind === "Account recovery" ? (
                  <button onClick={() => issue(r)}>
                    {ui("Issue private code")}
                  </button>
                ) : (
                  <div className="buttons">
                    <button onClick={() => review(r, "Approved")}>
                      {ui("Approve")}{" "}
                    </button>
                    <button onClick={() => review(r, "Declined")}>
                      {ui("Decline")}{" "}
                    </button>
                  </div>
                )
              ) : r.status === "Approved" ? (
                <button onClick={() => prepare(r)}>
                  {ui("Prepare pickup")}
                </button>
              ) : r.status === "Ready for pickup" ? (
                <div>
                  {r.lines.map((l) => (
                    <small key={l.medicine}>
                      {data.drug(l.medicine)} × {l.quantity}
                    </small>
                  ))}
                  {can("billing") && (
                    <button onClick={() => startRequest(r)}>
                      {ui("Create bill")}
                    </button>
                  )}
                </div>
              ) : (
                ui("Reviewed")
              ),
          ],
        ]}
      />
    </>
  );
}
