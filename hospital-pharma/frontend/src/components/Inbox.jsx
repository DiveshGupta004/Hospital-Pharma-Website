import { ui } from "../services/labels";
import { useState } from "react";
export default function Inbox({ owner, items }) {
  const key = "read:" + owner;
  const [read, set] = useState(() =>
    JSON.parse(localStorage.getItem(key) || "[]"),
  );
  function toggle(id) {
    const next = read.includes(id)
      ? read.filter((x) => x !== id)
      : [id, ...read].slice(0, 500);
    set(next);
    localStorage.setItem(key, JSON.stringify(next));
  }
  return (
    <details className="inbox">
      <summary>
        {ui("Notifications ·")}{" "}
        {items.filter(([id]) => !read.includes(id)).length} {ui("unread")}{" "}
      </summary>
      {!items.length && <p>{ui("You're up to date.")}</p>}
      {items.map(([id, label]) => (
        <div className="careRow" key={id}>
          {label}
          <button type="button" className="link" onClick={() => toggle(id)}>
            {ui(read.includes(id) ? "Mark unread" : "Mark read")}
          </button>
        </div>
      ))}
    </details>
  );
}
