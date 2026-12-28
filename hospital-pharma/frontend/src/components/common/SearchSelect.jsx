import { useState, Children } from "react";
import { ui } from "../../services/labels";
export default function SearchSelect({
  id,
  children,
  defaultValue = "",
  value,
  onChange,
  ...props
}) {
  const [q, set] = useState(""),
    [selected, pick] = useState(defaultValue);
  const current = value ?? selected;
  const items = Children.toArray(children);
  const matches = items.filter(
    (o) =>
      o.props.value &&
      Children.toArray(o.props.children)
        .join("")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const matching = new Set(matches);
  return (
    <span style={{ display: "grid", gap: 5, minWidth: 0 }}>
      <input
        id={id}
        aria-label={ui("Filter options")}
        placeholder={ui("Filter options")}
        type="search"
        value={q}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
        onChange={(e) => {
          set(e.target.value);
          if (current && e.target.value) {
            pick("");
            onChange?.({ target: { value: "" } });
          }
        }}
      />
      <select
        aria-label={props["aria-label"] || ui("Select…")}
        {...props}
        value={current}
        onChange={(e) => {
          pick(e.target.value);
          set("");
          onChange?.(e);
        }}
      >
        {items.filter(
          (o) => !o.props.value || o.props.value === current || matching.has(o),
        )}
      </select>
      {q && !matches.length && <small>{ui("No matches")}</small>}
    </span>
  );
}
