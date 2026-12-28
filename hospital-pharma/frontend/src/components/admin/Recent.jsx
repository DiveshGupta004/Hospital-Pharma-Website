import { usePortal } from "../../context/PortalContext";
import { date, money, net } from "../../services/portal";
import DataTable from "./DataTable";
export default function Recent() {
  const { data } = usePortal();
  return (
    <div className="recentSales">
      <div className="row mb-3">
        <h2>Recent sales</h2>
        <a href="#staff/sales">View all →</a>
      </div>
      <DataTable
        rows={data["sales?limit=5"].items}
        columns={[
          ["Invoice", "reference"],
          ["Date", (s) => date(s.createdAt)],
          ["Units", (s) => s.items.reduce((a, x) => a + x.quantity, 0)],
          [
            "Status",
            (s) => (
              <span className="badge">
                {s.refunds.length ? "Return recorded" : "Completed"}
              </span>
            ),
          ],
          ["Net amount", (s) => money(net(s), s.currency)],
        ]}
        empty="Completed sales will appear here."
      />
    </div>
  );
}
