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
      <button aria-label="Toggle sidebar" onClick={toggle}>
        <PanelLeft />
      </button>
      <b>{title}</b>
      <button
        style={{ marginLeft: "auto" }}
        aria-label="Refresh"
        onClick={refresh}
      >
        <RefreshCw />
      </button>
      <button className="user" onClick={() => set(!show)} aria-expanded={show}>
        <strong>{session.staff.email[0].toUpperCase()}</strong>
        <span>
          {session.staff.name || session.staff.email}
          <small>{admin ? "Administrator" : "Pharmacist"}</small>
        </span>
        <ChevronDown />
      </button>
      {show && (
        <div className="profile">
          <button onClick={password}>Change password</button>
          <button onClick={logout}>Sign out</button>
        </div>
      )}
    </div>
  );
}
