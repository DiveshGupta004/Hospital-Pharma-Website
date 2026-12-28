import { useState } from "react";
import { api } from "../services/api";
export default function PatientRecovery() {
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
      <summary>Reset patient password</summary>
      <div className="careGrid">
        <form className="card" onSubmit={submit}>
          <h3>Request recovery</h3>
          <label>
            Registered email
            <input name="email" type="email" required />
          </label>
          <button className="btn" disabled={busy}>
            Request code
          </button>
        </form>
        <form className="card" onSubmit={submit}>
          <h3>Use your code</h3>
          <label>
            Private code
            <input name="token" required minLength={64} maxLength={64} />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              name="password"
              minLength={12}
              required
            />
          </label>
          <button className="btn" disabled={busy}>
            Reset password
          </button>
        </form>
      </div>
      <p role="status">{msg}</p>
    </details>
  );
}
