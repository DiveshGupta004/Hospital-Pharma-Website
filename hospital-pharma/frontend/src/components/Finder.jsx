import { useEffect, useState } from "react";
import { api } from "../services/api";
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
        list="suggestions"
        onChange={(e) => {
          set(e.target.value);
          show([]);
        }}
        defaultValue={initial}
        placeholder="Search for a medicine..."
      />
      <datalist id="suggestions">
        {items.map((m) => (
          <option key={m._id} value={m.name}>
            {m.strength} · {m.form}
          </option>
        ))}
      </datalist>
      <button className="btn">Search</button>
    </form>
  );
}
