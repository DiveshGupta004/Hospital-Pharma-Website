import Heading from "../../components/admin/Heading";
import Alerts from "../../components/admin/Alerts";
import Recent from "../../components/admin/Recent";
import { Pill, Boxes, ShoppingCart } from "lucide-react";
export default function Dashboard() {
  return (
    <>
      <Heading
        title="Pharmacist overview"
        subtitle="Manage the dispensary and check stock before billing."
      />
      <div className="duo">
        <div className="sheet padded">
          <h2>Quick actions</h2>
          {[
            [ShoppingCart, "New sale", "billing"],
            [Pill, "Find a medicine", "medicines"],
            [Boxes, "Receive a batch", "inventory"],
          ].map(([Icon, name, id]) => (
            <a className="alertrow blue" href={"#staff/" + id} key={id}>
              <i>
                <Icon />
              </i>
              {name} →
            </a>
          ))}
        </div>
        <Alerts />
      </div>
      <Recent />
    </>
  );
}
