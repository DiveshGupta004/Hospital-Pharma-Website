import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { currency } from "../../services/portal";
export default function Modal({ config, close }) {
  const {
    title,
    fields = [],
    initial = {},
    submit,
    action = "Save",
    body,
    danger,
  } = config;
  const dialog = useRef();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  async function save(e) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget),
      payload = {};
    for (const [key, , type] of fields) {
      const raw = form.get(key);
      const value = type === "password" ? raw : raw.trim();
      if (value !== "")
        payload[key] =
          type === "number"
            ? Number(value)
            : type === "money"
              ? Math.round(Number(value) * 100)
              : value;
    }
    setBusy(true);
    setError("");
    try {
      await submit(payload);
      close();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-label={title}
    >
      <div className="row">
        <h2>{title}</h2>
        <button disabled={busy} onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {body && <div className="note">{body}</div>}
      {submit && (
        <form onSubmit={save}>
          <div className="fields">
            {fields.map(
              ([name, label, type = "text", optional = false, extra = {}]) => {
                const props = {
                  name,
                  required: !optional,
                  defaultValue:
                    type === "money" && initial[name] != null
                      ? initial[name] / 100
                      : (initial[name] ?? ""),
                  ...extra,
                };
                return (
                  <label key={name}>
                    {label}
                    {type === "money" ? " (" + currency + ")" : ""}
                    {optional ? " · optional" : ""}
                    {Array.isArray(type) ? (
                      <select {...props}>
                        <option value="">Select…</option>
                        {type.map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    ) : type === "textarea" ? (
                      <textarea rows="3" {...props} />
                    ) : (
                      <input
                        type={type === "money" ? "number" : type}
                        step={type === "money" ? "0.01" : undefined}
                        min={type === "money" ? 0 : undefined}
                        minLength={type === "password" ? 12 : undefined}
                        {...props}
                      />
                    )}
                  </label>
                );
              },
            )}
          </div>
          {error && <div role="alert">{error}</div>}
          <div className="actions">
            <button type="button" disabled={busy} onClick={close}>
              Cancel
            </button>
            <button className={danger ? "danger" : "primary"} disabled={busy}>
              {busy ? "Saving…" : action}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
