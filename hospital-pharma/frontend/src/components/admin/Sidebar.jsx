import { ui } from "../../services/labels";
import { allowed } from "../../services/access";
import {
  LayoutDashboard,
  Pill,
  Boxes,
  Truck,
  Users,
  ShoppingCart,
  ReceiptText,
  ChartColumn,
  Mail,
  Settings,
  Activity,
  ArrowUpRight,
  LogOut,
} from "lucide-react";
import { href } from "../../services/portal";
import { useAuth } from "../../context/AuthContext";
export const links = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["medicines", "Medicines", Pill],
  ["inventory", "Inventory", Boxes],
  ["suppliers", "Suppliers", Truck, true],
  ["staff", "Staff", Users, true],
  ["queue", "Patient requests", Mail],
  ["operations", "Operations", Truck],
  ["billing", "Billing", ShoppingCart],
  ["sales", "Sales history", ReceiptText],
  ["reports", "Reports", ChartColumn, true],
  ["enquiries", "Enquiries", Mail, true],
  ["settings", "Website settings", Settings, true],
];
export default function Sidebar({ page, admin, site, close }) {
  const { session, logout } = useAuth();
  return (
    <div className="rail">
      <a href="#home" className="brand">
        {site.logoUrl ? (
          <img src={site.logoUrl} alt="" width="40" height="40" />
        ) : (
          <Activity />
        )}
        <span>
          {site.hospital || "Carewell"}
          <small>{ui("Hospital Pharmacy")}</small>
        </span>
      </a>
      {links
        .filter((x) => admin || allowed(session.staff, x[0], x[3]))
        .map(([id, title, Icon]) => (
          <div key={id}>
            {["dashboard", "billing", "enquiries"].includes(id) && (
              <small>
                {
                  {
                    dashboard: ui("Workspace"),
                    billing: ui("Transactions"),
                    enquiries: ui("Communication"),
                  }[id]
                }
              </small>
            )}
            <a
              title={ui(title)}
              href={href(id)}
              onClick={close}
              aria-current={page === id ? "page" : undefined}
            >
              <Icon />
              <span>{ui(title)}</span>
            </a>
          </div>
        ))}
      <div className="railEnd">
        <a href="#home" title={ui("Public website")}>
          <ArrowUpRight />
          <span>{ui("Public website")}</span>
        </a>
        <button onClick={logout} title={ui("Sign out")}>
          <LogOut />
          <span>{ui("Sign out")}</span>
        </button>
      </div>
    </div>
  );
}
