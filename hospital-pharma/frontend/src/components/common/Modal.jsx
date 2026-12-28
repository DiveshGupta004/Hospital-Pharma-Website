import SearchSelect from "../common/SearchSelect.jsx";
import { ui } from "../../services/labels";
import { useState as useVisibility } from "react";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { currency } from "../../services/portal";
export default function Modal({ config, close }) {
  const [visible, reveal] = useVisibility(false);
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
      if (!value && e.currentTarget.elements.namedItem(key)?.required) {
        setError("Complete all required fields.");
        return;
      }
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
      aria-label={ui(title)}
    >
      <div className="row">
        <h2>{ui(title)}</h2>
        <button disabled={busy} onClick={close} aria-label={ui("Close")}>
          <X />
        </button>
      </div>
      {body && <div className="note">{ui(body)}</div>}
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
                const Choice =
                  Array.isArray(type) &&
                  (type.length > 10 || name.startsWith("medicine"))
                    ? SearchSelect
                    : "select";
                return (
                  <label key={name}>
                    {ui(label)}
                    {ui(type === "money" ? " (" + currency + ")" : "")}
                    {ui(optional ? " · optional" : "")}
                    {Array.isArray(type) ? (
                      <Choice {...props}>
                        <option value="">{ui("Select…")}</option>
                        {type.map(([k, v]) => (
                          <option key={k} value={k}>
                            {name === "method" ? ui(v) : v}
                          </option>
                        ))}
                      </Choice>
                    ) : type === "textarea" ? (
                      <textarea rows="3" {...props} />
                    ) : (
                      <input
                        type={
                          type === "money"
                            ? "number"
                            : visible && type === "password"
                              ? "text"
                              : type
                        }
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
          {fields.some((f) => f[2] === "password") && (
            <button
              type="button"
              className="link"
              aria-pressed={visible}
              onClick={() => reveal(!visible)}
            >
              {ui(visible ? "Hide" : "Show")} {ui("password")}{" "}
            </button>
          )}
          {error && <div role="alert">{ui(error)}</div>}
          <div className="actions">
            <button type="button" disabled={busy} onClick={close}>
              {ui("Cancel")}{" "}
            </button>
            <button className={danger ? "danger" : "primary"} disabled={busy}>
              {ui(busy ? "Saving…" : action)}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
