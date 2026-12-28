import { ui } from "../services/labels";
import { allowed } from "../services/access";
import PageBoundary from "../components/admin/PageBoundary";
import Operations from "../pages/admin/Operations";
import Queue from "../pages/admin/Queue";

import BatchTools from "../pharmaPlus/BatchTools";
import "../pharmaPlus/theme.css";
import { useEffect, useState } from "react";
import Sidebar, { links } from "../components/admin/Sidebar";
import Topbar from "../components/admin/Topbar";
import Modal from "../components/common/Modal";
import { useAuth } from "../context/AuthContext";
import { PortalContext } from "../context/PortalContext";
import { api } from "../services/api";
import { load } from "../services/portal";
import Dashboard from "../pages/admin/Dashboard";
import Pharmacy from "../pages/pharmacist/Dashboard";
import Medicines from "../pages/admin/Medicines";
import Inventory from "../pages/admin/Inventory";
import Suppliers from "../pages/admin/Suppliers";
import Staff from "../pages/admin/Staff";
import Billing from "../pages/admin/Billing";
import Sales from "../pages/admin/Sales";
import Reports from "../pages/admin/Reports";
import Enquiries from "../pages/admin/Enquiries";
import Settings from "../pages/admin/Settings";
import "./portal.css";
export default function AdminLayout({ section, site, setSite, alerts }) {
  const { session } = useAuth(),
    { token } = session,
    admin = session.staff.role === "admin";
  const [page, title] =
    links.find(
      ([id, , , restricted]) =>
        id === section && allowed(session.staff, id, restricted),
    ) || links[0];
  const View = {
    dashboard: admin ? Dashboard : Pharmacy,
    medicines: Medicines,
    inventory: Inventory,
    suppliers: Suppliers,
    staff: Staff,
    operations: Operations,
    queue: Queue,
    billing: Billing,
    sales: Sales,
    reports: Reports,
    enquiries: Enquiries,
    settings: Settings,
  }[page];
  const [data, set] = useState(),
    [error, fail] = useState(""),
    [version, reload] = useState(0),
    [dialog, open] = useState(null),
    [toast, notify] = useState(""),
    [compact, toggle] = useState(false),
    [mobile, drawer] = useState(false);
  function refresh() {
    reload((v) => v + 1);
  }
  useEffect(() => {
    let live = true;
    fail("");
    load(page, admin, token)
      .then((result) => {
        if (live) set({ page, result });
      })
      .catch((e) => {
        if (live) fail(e.message);
      });
    return () => {
      live = false;
    };
  }, [page, admin, token, version]);
  useEffect(() => {
    drawer(false);
    open(null);
  }, [page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => notify(""), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  async function send(path, body, method) {
    const result = await api(path, body, token, method).catch((e) => {
      notify(e.message);
      throw e;
    });
    if (path === "content") setSite(result);
    refresh();
    notify("Changes saved");
    return result;
  }
  function confirm(title, body, submit, action = "Confirm") {
    open({ title, body, submit, action, danger: true });
  }
  return (
    <PortalContext.Provider
      value={{
        can: (page) => allowed(session.staff, page),
        admin,
        token,
        open,
        send,
        refresh,
        confirm,
        notify,
        data: data?.result,
      }}
    >
      <div
        className={
          "portal " + (compact ? "compact " : "") + (mobile ? "drawer" : "")
        }
      >
        {mobile && (
          <button
            aria-label={ui("Close sidebar")}
            className="shade"
            onClick={() => drawer(false)}
          />
        )}
        <Sidebar
          page={page}
          admin={admin}
          close={() => drawer(false)}
          site={site}
        />
        <div className="workspace">
          <Topbar
            key={page}
            title={title}
            toggle={() =>
              window.matchMedia("(max-width:850px)").matches
                ? drawer(!mobile)
                : toggle(!compact)
            }
          />
          <div className="desk">
            {error ? (
              <div role="alert">
                {ui(error)} <button onClick={refresh}>{ui("Retry")}</button>
              </div>
            ) : data?.page === page ? (
              <PageBoundary
                key={page}
                title={title}
                retry={() => {
                  set(undefined);
                  refresh();
                }}
              >
                {page === "inventory" && <BatchTools />}
                <View key={page + String(alerts)} alerts={alerts} />
              </PageBoundary>
            ) : (
              <p role="status">
                {ui("Loading")} {ui(title)}…
              </p>
            )}
          </div>
        </div>
        {dialog && <Modal config={dialog} close={() => open(null)} />}
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {ui(toast)}
          </div>
        )}
      </div>
    </PortalContext.Provider>
  );
}
