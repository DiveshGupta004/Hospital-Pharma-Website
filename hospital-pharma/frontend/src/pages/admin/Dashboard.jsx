import { ui } from "../../services/labels";
import { Pill, Boxes, Wallet, Mail, Plus } from "lucide-react";
import { usePortal } from "../../context/PortalContext";
import { money, date } from "../../services/portal";
import StatCard from "../../components/admin/StatCard";
import Heading from "../../components/admin/Heading";
import Alerts from "../../components/admin/Alerts";
import RevenueChart from "../../components/admin/RevenueChart";
import Recent from "../../components/admin/Recent";
export default function Dashboard() {
  const { data } = usePortal(),
    s = data.dashboard;
  return (
    <>
      <Heading
        title={ui("Pharmacy overview")}
        subtitle={
          date(Date.now()) +
          " · " +
          s.pharmacists +
          " active pharmacists · " +
          s.suppliers +
          " suppliers"
        }
      >
        <a className="primary" href="#staff/billing">
          <Plus />
          {ui("New sale")}{" "}
        </a>
      </Heading>
      <div className="stats">
        <StatCard icon={Pill} name="Medicines" value={s.medicines} />
        <StatCard
          icon={Boxes}
          name="Available units"
          value={s.available}
          tone="green"
        />
        <StatCard
          icon={Wallet}
          name="Inventory value"
          value={money(s.valueMinor)}
          tone="purple"
          hint={s.unpricedUnits ? s.unpricedUnits + " units without cost" : ""}
        />
        <StatCard
          icon={Mail}
          name="Open enquiries"
          value={s.pendingEnquiries}
          tone="orange"
        />
      </div>
      <div className="duo">
        <RevenueChart items={data["sales/revenue"].items} />
        <Alerts />
      </div>
      <Recent />
    </>
  );
}
