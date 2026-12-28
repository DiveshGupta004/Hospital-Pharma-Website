import { Menu, X, UserRound } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { switchLanguage, t } from "../services/language";
import Logo from "./Logo";

export default function Navbar({ site, page }) {
  const [menu, setMenu] = useState(false);
  const { session } = useAuth();
  const links = [
    ["home", t("Home", "मुखपृष्ठ")],
    ["medicines", t("Medicines", "दवाएँ")],
    ["services", t("Services", "सेवाएँ")],
    ["prescriptions", t("Prescriptions", "पर्चे")],
    ["contact", t("Contact", "संपर्क")],
    ["patient", t("Patient portal", "रोगी पोर्टल")],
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
        <button className="link" onClick={switchLanguage}>
          {t("हिन्दी", "English")}
        </button>
        <a className="staff" href="#staff">
          <UserRound size={18} />
          {session
            ? t("My overview", "मेरा खाता")
            : t("Staff login", "स्टाफ लॉगिन")}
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
