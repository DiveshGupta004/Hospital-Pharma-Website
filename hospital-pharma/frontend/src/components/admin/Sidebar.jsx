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
  const { logout } = useAuth();
  return (
    <div className="rail">
      <a href="#home" className="brand">
        <Activity />
        <span>
          {site.hospital || "Carewell"}
          <small>Hospital Pharmacy</small>
        </span>
      </a>
      {links
        .filter((x) => admin || !x[3])
        .map(([id, title, Icon]) => (
          <div key={id}>
            {["dashboard", "billing", "enquiries"].includes(id) && (
              <small>
                {
                  {
                    dashboard: "Workspace",
                    billing: "Transactions",
                    enquiries: "Communication",
                  }[id]
                }
              </small>
            )}
            <a
              title={title}
              href={href(id)}
              onClick={close}
              aria-current={page === id ? "page" : undefined}
            >
              <Icon />
              <span>{title}</span>
            </a>
          </div>
        ))}
      <div className="railEnd">
        <a href="#home" title="Public website">
          <ArrowUpRight />
          <span>Public website</span>
        </a>
        <button onClick={logout} title="Sign out">
          <LogOut />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}
