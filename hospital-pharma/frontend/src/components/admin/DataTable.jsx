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
  const matches = search
    ? rows.filter((r) =>
        String(search(r)).toLowerCase().includes(query.trim().toLowerCase()),
      )
    : rows;
  const max = Math.max(0, Math.ceil(matches.length / 10) - 1),
    i = Math.min(page, max);
  return (
    <div className="sheet">
      {(search || children) && (
        <div className="tools">
          {search && (
            <div className="filter">
              <Search size={17} />
              <input
                type="search"
                aria-label="Search records"
                placeholder="Search records…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          )}
          {children}
        </div>
      )}
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              {columns.map(([h]) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matches.slice(i * 10, i * 10 + 10).map((row, n) => (
              <tr key={row._id || n}>
                {columns.map(([h, key]) => (
                  <td key={h} data-label={h}>
                    {(typeof key === "function" ? key(row) : row[key]) ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!matches.length && (
        <p className="empty">{query ? "No matching records." : empty}</p>
      )}
      {max > 0 && (
        <div className="row paginate">
          <span>
            {matches.length} records · Page {i + 1} of {max + 1}
          </span>
          <div>
            <button
              disabled={!i}
              aria-label="Previous"
              onClick={() => setPage(i - 1)}
            >
              <ChevronLeft />
            </button>
            <button
              disabled={i === max}
              aria-label="Next"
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
