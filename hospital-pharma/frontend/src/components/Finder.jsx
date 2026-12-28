import { Search } from "lucide-react";
import { navigate } from "../services/navigation";

export default function Finder({ initial = "" }) {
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
        defaultValue={initial}
        placeholder="Search for a medicine..."
      />
      <button className="btn">Search</button>
    </form>
  );
}
