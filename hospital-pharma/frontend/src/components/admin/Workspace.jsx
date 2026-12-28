import { ui } from "../../services/labels";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { listData } from "../../services/listData";
import { usePortal } from "../../context/PortalContext";
import { links } from "./Sidebar";
import Avatar from "../Avatar";
import Inbox from "../Inbox";
export default function Workspace({ owner, close }) {
  const { token, admin, can } = usePortal();
  const [q, set] = useState(""),
    [items, show] = useState([]),
    [queue, load] = useState(null);
  useEffect(() => {
    let active = true;
    if (owner && can("queue"))
      api("care/queue", null, token)
        .then((x) => {
          if (active)
            load(
              listData(x, "care/queue")
                .filter((r) => r.status === "Pending")
                .map((r) => [r._id, r.kind + " awaiting review"]),
            );
        })
        .catch(() => {
          if (active) load(false);
        });
    const timer = setTimeout(() => {
      if (q.trim())
        api("medicines?limit=6&q=" + encodeURIComponent(q.trim()), null, token)
          .then((x) => {
            if (active) show(x.items);
          })
          .catch(() => {});
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, owner, token]);
  if (owner)
    return (
      <>
        <Avatar token={token} staff />
        {!can("queue") ? null : queue ? (
          <Inbox owner={owner} items={queue} />
        ) : queue === false ? (
          "Requests unavailable"
        ) : (
          "Loading…"
        )}
      </>
    );
  return (
    <div className="grid gap-3">
      <input
        type="search"
        placeholder={ui("Find a page or medicine")}
        aria-label={ui("Workspace search")}
        value={q}
        onChange={(e) => {
          set(e.target.value);
          show([]);
        }}
      />
      {links
        .filter(
          (x) =>
            can(x[0]) &&
            (admin || !x[3]) &&
            (x[1] + " " + ui(x[1])).toLowerCase().includes(q.toLowerCase()),
        )
        .map(([id, label]) => (
          <a onClick={close} key={id} href={"#staff/" + id}>
            {ui(label)}
          </a>
        ))}
      {items.map((m) => (
        <a onClick={close} key={m._id} href={"#product/" + m._id}>
          {m.name} · {m.strength}
        </a>
      ))}
    </div>
  );
}
