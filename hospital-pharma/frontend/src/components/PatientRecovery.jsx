import { ui } from "../services/labels";
import { useState as useVisibility } from "react";
import { useState } from "react";
import { api } from "../services/api";
export default function PatientRecovery() {
  const [visible, reveal] = useVisibility(false);
  const [msg, note] = useState(""),
    [busy, lock] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const el = e.currentTarget;
    const fields = Object.fromEntries(new FormData(el));
    lock(true);
    try {
      await api("care/" + (fields.email ? "recovery" : "reset"), fields);
      note(
        fields.email
          ? "If registered, visit the pharmacy for identity verification and a private code."
          : "Password updated. Sign in above.",
      );
      el.reset();
    } catch (err) {
      note(err.message);
    } finally {
      lock(false);
    }
  }
  return (
    <details>
      <summary>{ui("Reset patient password")}</summary>
      <div className="careGrid">
        <form className="card" onSubmit={submit}>
          <h3>{ui("Request recovery")}</h3>
          <label>
            {ui("Registered email")}{" "}
            <input name="email" type="email" required />
          </label>
          <button className="btn" disabled={busy}>
            {ui("Request code")}{" "}
          </button>
        </form>
        <form className="card" onSubmit={submit}>
          <h3>{ui("Use your code")}</h3>
          <label>
            {ui("Private code")}{" "}
            <input name="token" required minLength={64} maxLength={64} />
          </label>
          <label>
            {ui("New password")}{" "}
            <input
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              name="password"
              minLength={12}
              required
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
          <button className="btn" disabled={busy}>
            {ui("Reset password")}{" "}
          </button>
        </form>
      </div>
      <p role="status">{msg}</p>
    </details>
  );
}
