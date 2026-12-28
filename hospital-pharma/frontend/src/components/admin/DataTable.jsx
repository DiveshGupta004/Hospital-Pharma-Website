import { ui } from "../../services/labels";
import { useState } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
export default function DataTable({
  rows,
  columns,
  search,
  empty = "No records yet.",
  children,
}) {
  const [query, setQuery] = useState(""),
    [page, setPage] = useState(0);
  const [sort, order] = useState({ key: "", dir: 1 });
  const sortable = columns
    .map(([heading, key, sortKey]) => [heading, sortKey || key])
    .filter(([, key]) => typeof key === "string");
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = search
    ? rows.filter((r) => {
        const value = String(search(r)).toLowerCase();
        return terms.every((q) => value.includes(q));
      })
    : rows;
  const sorted = sort.key
    ? [...matches].sort(
        (a, b) =>
          sort.dir *
          String(a[sort.key] ?? "").localeCompare(
            String(b[sort.key] ?? ""),
            "en-IN",
            { numeric: true, sensitivity: "base" },
          ),
      )
    : matches;
  const max = Math.max(0, Math.ceil(matches.length / 10) - 1),
    i = Math.min(page, max);
  return (
    <div className="sheet records">
      {(search || children || sortable.length > 0) && (
        <div className="tools">
          {search && (
            <div className="filter">
              <Search size={17} />
              <input
                type="search"
                aria-label={ui("Search records")}
                placeholder={ui("Search records…")}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          )}
          {sortable.length > 0 && (
            <select
              aria-label={ui("Sort records")}
              value={sort.key}
              onChange={(e) => {
                order({ key: e.target.value, dir: 1 });
                setPage(0);
              }}
            >
              <option value="">{ui("Sort by")}</option>
              {sortable.map(([h, k]) => (
                <option key={k} value={k}>
                  {ui(h)}
                </option>
              ))}
            </select>
          )}
          {sort.key && (
            <button
              aria-label={ui("Reverse order")}
              onClick={() => order({ ...sort, dir: -sort.dir })}
            >
              {ui(sort.dir === 1 ? "↑" : "↓")}
            </button>
          )}
          {children}
        </div>
      )}
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              {columns.map(([h]) => (
                <th key={h}>{ui(h)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.slice(i * 10, i * 10 + 10).map((row, n) => (
              <tr key={row._id || n}>
                {columns.map(([h, key]) => (
                  <td key={h} data-label={ui(h)}>
                    {(typeof key === "function"
                      ? key(row)
                      : ["status", "role"].includes(key)
                        ? ui(row[key])
                        : row[key]) ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!matches.length && (
        <p className="empty">{ui(query ? "No matching records." : empty)}</p>
      )}
      {max > 0 && (
        <div className="row paginate">
          <span>
            {matches.length} {ui("records · Page")} {i + 1} {ui("of")} {max + 1}
          </span>
          <div>
            <button
              disabled={!i}
              aria-label={ui("Previous")}
              onClick={() => setPage(i - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              disabled={i === max}
              aria-label={ui("Next")}
              onClick={() => setPage(i + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
