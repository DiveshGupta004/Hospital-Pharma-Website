import { ui } from "../../services/labels";
export default function Heading({ title, subtitle, children }) {
  return (
    <div className="heading row">
      <div>
        <h1>{ui(title)}</h1>
        {subtitle && <p>{ui(subtitle)}</p>}
      </div>
      {children}
    </div>
  );
}
