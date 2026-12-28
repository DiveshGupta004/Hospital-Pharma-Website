import { useState, useEffect } from "react";
import { usePortal } from "../context/PortalContext";
export default function Tools() {
  const { token } = usePortal();
  const [dark, toggle] = useState(
    () => localStorage.getItem("pharmaNight") === "1",
  );
  const [alerts, set] = useState(null);
  useEffect(() => {
    document.documentElement.classList.toggle("pharmaNight", dark);
    localStorage.setItem("pharmaNight", dark ? "1" : "0");
    return () => document.documentElement.classList.remove("pharmaNight");
  }, [dark]);
  useEffect(() => {
    const c = new AbortController();
    async function load() {
      try {
        const r = await fetch("/api/inventory/alerts", {
          signal: c.signal,
          headers: { Authorization: "Bearer " + token },
        });
        if (!r.ok) throw Error();
        const a = await r.json();
        set([
          ["Low stock", a.low.length, "alerts"],
          ["Expiring soon", a.upcoming.length, "upcoming"],
          ["Expired", a.expired.length, "expired"],
        ]);
      } catch {
        if (!c.signal.aborted) set(false);
      }
    }
    load();
    const timer = setInterval(load, 120000);
    return () => {
      clearInterval(timer);
      c.abort();
    };
  }, [token]);
  return (
    <div className="plus tools hidePrint">
      <button onClick={() => toggle(!dark)}>
        {dark ? "Light" : "Dark"} mode
      </button>
      <details>
        <summary>
          Alerts ·{" "}
          {alerts
            ? alerts.reduce((s, a) => s + a[1], 0)
            : alerts === false
              ? "Unavailable"
              : "…"}
        </summary>
        {alerts &&
          alerts.map(([name, n, tab]) => (
            <a
              key={tab}
              href={"#staff/inventory?" + tab}
              onClick={(e) => (e.currentTarget.parentElement.open = false)}
            >
              {name} · {n}
            </a>
          ))}
      </details>
    </div>
  );
}
