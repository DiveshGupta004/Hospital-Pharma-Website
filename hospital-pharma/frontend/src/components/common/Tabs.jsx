import { ui } from "../../services/labels";
export default function Tabs({ options, value, onChange }) {
  return (
    <div className="tabs">
      {options.map((x) => (
        <button key={x} aria-pressed={value === x} onClick={() => onChange(x)}>
          {ui(x)}
        </button>
      ))}
    </div>
  );
}
