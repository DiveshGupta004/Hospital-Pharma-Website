import { ui } from "../../services/labels";
import { usePortal } from "../../context/PortalContext";
import { date, money, net } from "../../services/portal";
import DataTable from "./DataTable";
export default function Recent() {
  const { data } = usePortal();
  return (
    <div className="recentSales">
      <div className="row mb-3">
        <h2>{ui("Recent sales")}</h2>
        <a href="#staff/sales">{ui("View all →")}</a>
      </div>
      <DataTable
        rows={data["sales?limit=5"].items}
        columns={[
          ["Invoice", (s) => s.invoiceNumber || s.reference],
          ["Date", (s) => date(s.createdAt)],
          ["Units", (s) => s.items.reduce((a, x) => a + x.quantity, 0)],
          [
            "Status",
            (s) => (
              <span className="badge">
                {ui(s.refunds.length ? "Return recorded" : "Completed")}
              </span>
            ),
          ],
          ["Net amount", (s) => money(net(s), s.currency)],
        ]}
        empty={ui("Completed sales will appear here.")}
      />
    </div>
  );
}
