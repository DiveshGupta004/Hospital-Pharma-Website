import { switchLanguage, hindi } from "../../services/language";
import { ui } from "../../services/labels";
import Workspace from "./Workspace";
import { Search } from "lucide-react";
import { useState } from "react";
import { PanelLeft, RefreshCw, ChevronDown } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { usePortal } from "../../context/PortalContext";
export default function Topbar({ toggle, title }) {
  const { session, logout } = useAuth(),
    { open, send, refresh, admin } = usePortal(),
    [show, set] = useState(false);
  function password() {
    set(false);
    open({
      title: "Change password",
      fields: [
        ["currentPassword", "Current password", "password"],
        ["newPassword", "New password (12+ characters)", "password"],
      ],
      submit: async (body) => {
        await send("auth/change-password", body);
        window.location.reload();
      },
    });
  }
  return (
    <div className="top">
      <button aria-label={ui("Toggle sidebar")} onClick={toggle}>
        <PanelLeft />
      </button>
      <b>{ui(title)}</b>
      <button
        style={{ marginLeft: "auto" }}
        aria-label={ui("Search workspace")}
        onClick={() =>
          open({
            title: "Search",
            body: <Workspace close={() => open(null)} />,
          })
        }
      >
        <Search />
      </button>
      <button aria-label={ui("Refresh")} onClick={refresh}>
        <RefreshCw />
      </button>
      <button className="user" onClick={() => set(!show)} aria-expanded={show}>
        <strong>{session.staff.email[0].toUpperCase()}</strong>
        <span>
          {session.staff.name || session.staff.email}
          <small>{ui(admin ? "Administrator" : "Pharmacist")}</small>
        </span>
        <ChevronDown />
      </button>
      {show && (
        <div className="profile">
          <button onClick={switchLanguage}>
            {hindi ? "English" : "हिन्दी"}
          </button>
          <button
            onClick={() => {
              set(false);
              open({
                title: "My account",
                body: <Workspace owner={session.staff.id} />,
              });
            }}
          >
            {ui("My account")}{" "}
          </button>
          <button onClick={password}>{ui("Change password")}</button>
          <button onClick={logout}>{ui("Sign out")}</button>
        </div>
      )}
    </div>
  );
}
