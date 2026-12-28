import { usePortal } from "../../context/PortalContext";
import DataTable from "./DataTable";
import { money, date } from "../../services/portal";
export default function Purchases() {
  const { data } = usePortal();
  const supplier = (r) =>
    data.suppliers.find((x) => x._id === r.supplier)?.name ||
    "Archived · " + r.supplier.slice(-6);
  return (
    <DataTable
      rows={data["inventory/purchases"]}
      search={(x) =>
        [supplier(x), x.reference, x.batchNumber, data.drug(x.medicine)].join(
          " ",
        )
      }
      columns={[
        ["Reference", "reference"],
        ["Received", (x) => date(x.createdAt)],
        ["Supplier", supplier],
        ["Medicine", (x) => data.drug(x.medicine)],
        ["Batch", "batchNumber"],
        ["Units", "received"],
        [
          "Cost",
          (x) =>
            x.costMinor != null ? money(x.received * x.costMinor) : "Unknown",
        ],
      ]}
    />
  );
}
