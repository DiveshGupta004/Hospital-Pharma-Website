import { ui } from "../services/labels";
import PurchaseHistory from "../components/PurchaseHistory";
import { outstanding } from "../services/dispensing";
import { useState as useVisibility } from "react";
import Avatar from "../components/Avatar";
import PrescriptionUpload from "../components/PrescriptionUpload";
import Inbox from "../components/Inbox";
import { useState, useEffect } from "react";
import { api } from "../services/api";
import { download } from "../services/files";
import { money, date, net } from "../services/portal";
import PatientRecovery from "../components/PatientRecovery";
import Page from "../components/Page";
const request = (path, body, method) =>
  api("care/" + path, body, "cookie", method);
export default function Patient() {
  const [visible, reveal] = useVisibility(false);

  const [data, set] = useState(),
    [newUser, signup] = useState(false),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  useEffect(() => {
    let live = true;
    request("me")
      .then((x) => {
        if (live) set(x);
      })
      .catch(() => {
        if (live) set(null);
      });
    return () => {
      live = false;
    };
  }, []);
  const [success, done] = useState(false);
  async function act(fn, reload = true) {
    if (busy) return;
    lock(true);
    done(false);
    warn("");
    try {
      await fn();
      if (reload) set(await request("me"));
    } catch (e) {
      warn(e.message);
      if (e.message.includes("Sign in")) set(null);
    } finally {
      lock(false);
    }
  }
  function form(fn) {
    return (e) => {
      e.preventDefault();
      const el = e.currentTarget;
      const d = Object.fromEntries(new FormData(el));
      act(async () => {
        await fn(d, el);
        done(true);
      });
    };
  }
  return (
    <Page title={ui(data ? "My pharmacy" : "Patient portal")}>
      <div className="care">
        {success && !error && <p role="status">{ui("Changes saved")}</p>}
        {error && <p role="alert">{ui(error)}</p>}
        {data === undefined ? (
          ui("Checking session…")
        ) : !data ? (
          <>
            <form
              className="card"
              onSubmit={form((d) => request(newUser ? "register" : "login", d))}
            >
              <h2>{ui(newUser ? "Create account" : "Patient sign in")}</h2>
              {newUser && (
                <label>
                  {ui("Name")} <input name="name" maxLength={80} required />
                </label>
              )}
              <label>
                {ui("Email")} <input name="email" type="email" required />
              </label>
              <label>
                {ui("Password")}{" "}
                <input
                  name="password"
                  type={visible ? "text" : "password"}
                  required
                  minLength={12}
                  placeholder={ui("12 or more characters")}
                />
              </label>
              <button
                type="button"
                className="link"
                aria-pressed={visible}
                onClick={() => reveal(!visible)}
              >
                {ui(visible ? "Hide" : "Show")} {ui("password")}{" "}
              </button>
              <button disabled={busy} className="btn">
                {ui(newUser ? "Register" : "Sign in")}
              </button>
              <button
                type="button"
                className="link"
                onClick={() => {
                  signup(!newUser);
                  warn("");
                }}
              >
                {ui(newUser ? "Back to sign in" : "Create patient account")}
              </button>
            </form>
            <PatientRecovery />
          </>
        ) : (
          <>
            <div className="careRow">
              <div>
                <h2>{data.profile.name}</h2>
                <p>
                  {ui("Patient ID ·")} {data.profile.id}
                </p>
                <small>
                  {ui("Show this ID at checkout to link your purchase.")}
                </small>
              </div>
              <button
                className="link"
                onClick={() =>
                  act(async () => {
                    await request("logout", {});
                    set(null);
                  }, false)
                }
              >
                {ui("Sign out")}{" "}
              </button>
            </div>
            <Inbox
              owner={data.profile.id}
              items={[
                ...data.requests.map((r) => [
                  r._id + r.status,
                  ui(r.kind) + " · " + ui(r.status),
                ]),
                ...data.sales
                  .filter(
                    (s) =>
                      s.reminderDate &&
                      s.reminderDate <= new Date().toLocaleDateString("sv-SE"),
                  )
                  .map((s) => [
                    s._id + s.reminderDate,
                    ui("Refill due") +
                      " " +
                      s.reminderDate +
                      " · " +
                      s.items.map((i) => i.name).join(", "),
                  ]),
              ]}
            />
            <div className="careGrid">
              <form
                className="card"
                onSubmit={form((d) => request("profile", d, "PATCH"))}
              >
                <h3>{ui("My profile")}</h3>
                <Avatar />
                <p>{data.profile.email}</p>
                <label>
                  {ui("Name")}{" "}
                  <input
                    name="name"
                    required
                    defaultValue={data.profile.name}
                  />
                </label>
                <label>
                  {ui("Phone")}{" "}
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={data.profile.phone}
                  />
                </label>
                <button className="btn" disabled={busy}>
                  {ui("Save profile")}{" "}
                </button>
              </form>
              <PrescriptionUpload act={act} busy={busy} />
            </div>
            <div className="careRow">
              <h2>{ui("Requests")}</h2>
              <button className="link" onClick={() => act(() => {})}>
                {ui("Refresh")}{" "}
              </button>
            </div>
            {!data.requests.length && <p>{ui("No requests yet.")}</p>}
            {data.requests.map((r) => (
              <div className="careRow" key={r._id}>
                <div>
                  {date(r.createdAt)} · {ui(r.kind)} · <b>{ui(r.status)}</b>
                  <p>{r.note}</p>
                  <ol className="timeline">
                    {[
                      ["Submitted", r.createdAt],
                      [
                        r.status === "Declined" ? "Declined" : "Approved",
                        r.reviewedAt,
                      ],
                      ["Ready for pickup", r.readyAt],
                      ["Dispensed", r.dispensedAt],
                      ["Cancelled", r.cancelledAt],
                    ]
                      .filter((x) => x[1])
                      .map(([stage, at]) => (
                        <li key={stage}>
                          {ui(stage)} · {date(at)}
                        </li>
                      ))}
                  </ol>
                  {["Refill", "Prescription"].includes(r.kind) &&
                    ["Pending", "Approved", "Ready for pickup"].includes(
                      r.status,
                    ) && (
                      <details>
                        <summary>{ui("Cancel request")}</summary>
                        <form
                          onSubmit={form((d) =>
                            request("requests/" + r._id + "/cancel", d),
                          )}
                        >
                          <label>
                            {ui("Reason")}
                            <input name="reason" required maxLength={180} />
                          </label>
                          <button disabled={busy}>
                            {ui("Confirm cancellation")}
                          </button>
                        </form>
                      </details>
                    )}
                  {r.cancelledBy && <p>{ui(r.cancelledBy)}</p>}
                  {r.reason && (
                    <p>
                      {ui("Reason ·")} {r.reason}
                    </p>
                  )}
                </div>
                {r.kind === "Prescription" && (
                  <button
                    className="link"
                    onClick={() =>
                      act(
                        () =>
                          download(
                            "care/prescriptions/" + r._id,
                            "prescription.jpg",
                            "cookie",
                          ),
                        false,
                      )
                    }
                  >
                    {ui("Download image")}{" "}
                  </button>
                )}
              </div>
            ))}
            <h2>{ui("Purchases")}</h2>
            <PurchaseHistory sales={data.sales}>
              {(s) => (
                <div className="careRow" key={s._id}>
                  <div>
                    <form
                      onSubmit={form((d) =>
                        request(
                          "reminders/" + s._id,
                          { date: d.date || null },
                          "PATCH",
                        ),
                      )}
                    >
                      <label>
                        {ui("Refill reminder")}{" "}
                        <input
                          type="date"
                          name="date"
                          defaultValue={s.reminderDate || ""}
                        />
                      </label>
                      <button className="link" disabled={busy}>
                        {ui("Save reminder")}{" "}
                      </button>
                    </form>
                    <small>
                      {s.invoiceNumber || s.reference} {ui("· Balance")}{" "}
                      {money(outstanding(s), s.currency)}
                    </small>
                    {date(s.createdAt)} · {money(net(s), s.currency)}
                    <p>
                      {s.items
                        .map((i) => i.name + " × " + i.quantity)
                        .join(", ")}
                    </p>
                  </div>
                  <button
                    className="link"
                    onClick={() =>
                      act(
                        () =>
                          download(
                            "care/invoice/" + s._id,
                            "invoice.pdf",
                            "cookie",
                          ),
                        false,
                      )
                    }
                  >
                    {ui("Invoice PDF")}{" "}
                  </button>
                  <button
                    className="btn"
                    disabled={
                      busy ||
                      data.requests.some(
                        (r) =>
                          r.sale === s._id &&
                          ["Pending", "Approved", "Ready for pickup"].includes(
                            r.status,
                          ),
                      )
                    }
                    onClick={() => act(() => request("refill/" + s._id, {}))}
                  >
                    {ui("Request refill")}{" "}
                  </button>
                </div>
              )}
            </PurchaseHistory>
          </>
        )}
      </div>
    </Page>
  );
}
