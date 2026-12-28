import { ui } from "../../services/labels";
import { TriangleAlert, Clock3, CircleX } from "lucide-react";
import { usePortal } from "../../context/PortalContext";
export default function Alerts() {
  const { data } = usePortal(),
    alerts = data["inventory/alerts"];
  return (
    <div className="sheet padded">
      <div className="row">
        <h2>{ui("Stock alerts")}</h2>
        <a href="#staff/inventory">{ui("Inventory →")}</a>
      </div>
      {[
        [TriangleAlert, "Low stock", alerts.low, "orange", "alerts"],
        [Clock3, "Expires within 30 days", alerts.upcoming, "blue", "upcoming"],
        [CircleX, "Expired batches", alerts.expired, "red", "expired"],
      ].map(([Icon, title, rows, c, tab]) => (
        <a
          className={"alertrow " + c}
          href={"#staff/inventory?" + tab}
          key={title}
        >
          <i>
            <Icon />
          </i>
          <div>
            {ui(title)}
            <small>
              {ui(
                rows.length
                  ? (rows[0].name || data.drug(rows[0].medicine)) +
                      (rows.length > 1 ? " + " + (rows.length - 1) : "")
                  : "All clear",
              )}
            </small>
          </div>
          <b>{rows.length}</b>
        </a>
      ))}
    </div>
  );
}
