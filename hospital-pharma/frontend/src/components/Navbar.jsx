import { Menu, X, UserRound } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Logo from "./Logo";

export default function Navbar({ site, page }) {
  const [menu, setMenu] = useState(false);
  const { session } = useAuth();
  const links = [
    ["home", "Home"],
    ["medicines", "Medicines"],
    ["services", "Services"],
    ["about", "About us"],
    ["contact", "Contact"],
    ["patient", "Patient portal"],
  ];
  return (
    <header>
      <div className="wrap bar">
        <Logo site={site} />
        <nav className={menu ? "open" : ""}>
          {links.map(([id, title]) => (
            <a
              className={page === id ? "active" : ""}
              href={"#" + id}
              key={id}
              onClick={() => setMenu(false)}
            >
              {title}
            </a>
          ))}
        </nav>
        <a className="staff" href="#staff">
          <UserRound size={18} />
          {session ? "My overview" : "Staff login"}
        </a>
        <button
          className="hamb"
          aria-label="Menu"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
