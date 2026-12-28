import { ui } from "../../services/labels";
import { usePortal } from "../../context/PortalContext";
import { useAuth } from "../../context/AuthContext";
import { money, date } from "../../services/portal";
export default function Register() {
  const { data, send, open } = usePortal(),
    { session } = useAuth();
  const records = data["accounts/register"].filter(
    (r) => r.actor === session.staff.id,
  );
  const active = records.find((r) => r.active);
  function action() {
    open({
      title: active ? "Close register" : "Open register",
      body: "Per staff account. Counts INR cash receipts less refunds only. Finish pending sales before closing.",
      fields: [
        [
          active ? "counted" : "opening",
          active ? "Counted cash" : "Opening float",
          "money",
        ],
      ],
      submit: (d) =>
        send(
          "accounts/register" + (active ? "/" + active._id + "/close" : ""),
          d,
        ),
    });
  }
  return (
    <details className="sheet padded">
      <summary>
        {ui("Cash register ·")}{" "}
        {ui(active ? "Open · " + money(active.opening) : "Closed")}
      </summary>
      <button onClick={action}>
        {ui(active ? "Close register" : "Open register")}
      </button>
      {records
        .filter((r) => r.end)
        .slice(0, 8)
        .map((r) => (
          <p key={r._id}>
            {date(r.end)} {ui("· Expected")} {money(r.expected)}{" "}
            {ui("· Counted")} {money(r.counted)} {ui("· Difference")}{" "}
            {money(r.counted - r.expected)}
          </p>
        ))}
    </details>
  );
}
