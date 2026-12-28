import { useState, useEffect } from "react";
import { api } from "../services/api";
import { upload, download } from "../services/files";
import { money, date, net } from "../services/portal";
import PatientRecovery from "../components/PatientRecovery";
import Page from "../components/Page";
const request = (path, body, method) =>
  api("care/" + path, body, "cookie", method);
export default function Patient() {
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
  async function act(fn, reload = true) {
    if (busy) return;
    lock(true);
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
      act(() => fn(d, el));
    };
  }
  return (
    <Page title={data ? "My pharmacy" : "Patient portal"}>
      <div className="care">
        {error && <p role="alert">{error}</p>}
        {data === undefined ? (
          "Checking session…"
        ) : !data ? (
          <>
            <form
              className="card"
              onSubmit={form((d) => request(newUser ? "register" : "login", d))}
            >
              <h2>{newUser ? "Create account" : "Patient sign in"}</h2>
              {newUser && (
                <label>
                  Name
                  <input name="name" maxLength={80} required />
                </label>
              )}
              <label>
                Email
                <input name="email" type="email" required />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  required
                  minLength={12}
                  placeholder="12 or more characters"
                />
              </label>
              <button disabled={busy} className="btn">
                {newUser ? "Register" : "Sign in"}
              </button>
              <button
                type="button"
                className="link"
                onClick={() => {
                  signup(!newUser);
                  warn("");
                }}
              >
                {newUser ? "Back to sign in" : "Create patient account"}
              </button>
            </form>
            <PatientRecovery />
          </>
        ) : (
          <>
            <div className="careRow">
              <div>
                <h2>{data.profile.name}</h2>
                <p>Patient ID · {data.profile.id}</p>
                <small>Show this ID at checkout to link your purchase.</small>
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
                Sign out
              </button>
            </div>
            <div className="careGrid">
              <form
                className="card"
                onSubmit={form((d) => request("profile", d, "PATCH"))}
              >
                <h3>My profile</h3>
                <p>{data.profile.email}</p>
                <label>
                  Name
                  <input
                    name="name"
                    required
                    defaultValue={data.profile.name}
                  />
                </label>
                <label>
                  Phone
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={data.profile.phone}
                  />
                </label>
                <button className="btn" disabled={busy}>
                  Save profile
                </button>
              </form>
              <form
                className="card"
                onSubmit={form(async (d, el) => {
                  await upload("care/prescriptions", d.image, "cookie");
                  el.reset();
                })}
              >
                <h3>Prescription review</h3>
                <p>
                  Use fictional examples only. Upload a JPG, PNG or WebP up to 4
                  MB.
                </p>
                <label>
                  Prescription image
                  <input
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    required
                  />
                </label>
                <button disabled={busy} className="btn">
                  Send for review
                </button>
              </form>
            </div>
            <div className="careRow">
              <h2>Requests</h2>
              <button className="link" onClick={() => act(() => {})}>
                Refresh
              </button>
            </div>
            {!data.requests.length && <p>No requests yet.</p>}
            {data.requests.map((r) => (
              <div className="careRow" key={r._id}>
                <div>
                  {date(r.createdAt)} · {r.kind} · <b>{r.status}</b>
                  <p>{r.note}</p>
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
                    Download image
                  </button>
                )}
              </div>
            ))}
            <h2>Purchases</h2>
            {!data.sales.length && <p>No purchases linked yet.</p>}
            {data.sales.map((s) => (
              <div className="careRow" key={s._id}>
                <div>
                  {date(s.createdAt)} · {money(net(s), s.currency)}
                  <p>
                    {s.items.map((i) => i.name + " × " + i.quantity).join(", ")}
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
                  Invoice PDF
                </button>
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => act(() => request("refill/" + s._id, {}))}
                >
                  Request refill
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </Page>
  );
}
