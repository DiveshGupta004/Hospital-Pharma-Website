import { useEffect, useState } from "react";
import { api } from "../services/api";
import { t as tr } from "../services/language";
import { money } from "../services/portal";
import { Search } from "lucide-react";
import { navigate } from "../services/navigation";

export default function Finder({ initial = "" }) {
  const [term, set] = useState(""),
    [items, show] = useState([]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      if (term.trim().length >= 2)
        api("medicines?limit=6&q=" + encodeURIComponent(term.trim()))
          .then((x) => {
            if (live) show(x.items);
          })
          .catch(() => {});
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [term]);
  return (
    <form
      className="finder"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(
          "medicines?q=" + encodeURIComponent(e.target.elements.q.value.trim()),
        );
      }}
    >
      <Search size={23} />
      <input
        type="search"
        maxLength="80"
        aria-label="Search medicines"
        name="q"
        autoComplete="off"
        onKeyDown={(e) => {
          if (e.key === "Escape") show([]);
        }}
        onChange={(e) => {
          set(e.target.value);
          show([]);
        }}
        defaultValue={initial}
        placeholder={tr("Search for a medicine...", "दवा खोजें...")}
      />
      {items.length > 0 && (
        <div className="suggestions">
          {items.map((m) => (
            <a key={m._id} href={"#product/" + m._id}>
              {m.imageUrl && (
                <img
                  width="38"
                  height="38"
                  alt=""
                  src={m.imageUrl}
                  referrerPolicy="no-referrer"
                />
              )}
              {m.name} · {m.strength} {m.priceMinor > 0 && money(m.priceMinor)}
            </a>
          ))}
        </div>
      )}
      <button className="btn">{tr("Search", "खोजें")}</button>
    </form>
  );
}
