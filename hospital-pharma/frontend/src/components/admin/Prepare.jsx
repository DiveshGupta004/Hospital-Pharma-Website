import SearchSelect from "../common/SearchSelect.jsx";
import { ui } from "../../services/labels";
import { useState } from "react";
import { label } from "../../services/portal";
export default function Prepare({ medicines, onChange }) {
  const [lines, set] = useState([{ medicine: "", quantity: 1 }]);
  function change(next) {
    set(next);
    onChange(next);
  }
  return (
    <div className="grid gap-3">
      <p>
        {ui(
          "Verify the prescription, medicine, quantity and stock before marking ready. Stock is deducted at checkout.",
        )}{" "}
      </p>
      {lines.map((x, i) => (
        <div key={i}>
          <label>
            {ui("Medicine")}{" "}
            <SearchSelect
              value={x.medicine}
              onChange={(e) =>
                change(
                  lines.map((l, j) =>
                    j === i ? { ...l, medicine: e.target.value } : l,
                  ),
                )
              }
            >
              <option value="">{ui("Select…")}</option>
              {medicines
                .filter((m) => m.priceMinor > 0)
                .map((m) => (
                  <option key={m._id} value={m._id}>
                    {label(m)} · {m.manufacturer}
                  </option>
                ))}
            </SearchSelect>
          </label>
          <label>
            {ui("Units")}{" "}
            <input
              type="number"
              min="1"
              value={x.quantity}
              onChange={(e) =>
                change(
                  lines.map((l, j) =>
                    i === j ? { ...l, quantity: e.target.value } : l,
                  ),
                )
              }
            />
          </label>
          {lines.length > 1 && (
            <button onClick={() => change(lines.filter((_, j) => i !== j))}>
              {ui("Remove")}{" "}
            </button>
          )}
        </div>
      ))}
      <button
        disabled={lines.length >= 20}
        onClick={() => change([...lines, { medicine: "", quantity: 1 }])}
      >
        {ui("Add another medicine")}{" "}
      </button>
    </div>
  );
}
