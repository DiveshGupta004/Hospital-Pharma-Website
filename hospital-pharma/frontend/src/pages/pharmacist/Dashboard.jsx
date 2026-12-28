import { ui } from "../../services/labels";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
import Alerts from "../../components/admin/Alerts";
import Recent from "../../components/admin/Recent";
import { Pill, Boxes, ShoppingCart, Clock, Clipboard } from "lucide-react";
export default function Dashboard() {
  const { can } = usePortal();
  return (
    <>
      <Heading
        title={ui("Pharmacist overview")}
        subtitle={ui("Manage the dispensary and check stock before billing.")}
      />
      <div className="duo">
        <div className="sheet padded">
          <h2>{ui("Quick actions")}</h2>
          {[
            [ShoppingCart, "New sale", "billing"],
            [Clipboard, "Patient requests", "queue"],
            [Clock, "Attendance", "operations"],
            [Pill, "Find a medicine", "medicines"],
            [Boxes, "Receive a batch", "inventory"],
          ]
            .filter((x) => can(x[2]))
            .map(([Icon, name, id]) => (
              <a className="alertrow blue" href={"#staff/" + id} key={id}>
                <i>
                  <Icon />
                </i>
                {ui(name)} →
              </a>
            ))}
        </div>
        {can("inventory") && <Alerts />}
      </div>
      <Recent />
    </>
  );
}
