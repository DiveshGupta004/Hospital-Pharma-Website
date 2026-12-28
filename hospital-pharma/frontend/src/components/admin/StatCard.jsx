import { ui } from "../../services/labels";
export default function StatCard({
  icon: Icon,
  name,
  value,
  tone = "blue",
  hint,
}) {
  return (
    <div className={"stat " + tone}>
      <i>
        <Icon />
      </i>
      <div>
        <p>{ui(name)}</p>
        <strong>{value}</strong>
        {hint && <small>{hint}</small>}
      </div>
    </div>
  );
}
