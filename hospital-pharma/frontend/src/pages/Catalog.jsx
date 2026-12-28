import { Pill, ChevronRight } from "lucide-react";
import { navigate } from "../services/navigation";
import Finder from "../components/Finder";
import Page from "../components/Page";
import Loader from "../components/Loader";

export default function Catalog({ query }) {
  const params = new URLSearchParams(query),
    q = params.get("q") || "",
    form = params.get("form"),
    page = Number(params.get("page")) || 1;
  const url = new URLSearchParams({ page: String(page), limit: "12" });
  if (params.get("category")) url.set("category", params.get("category"));
  if (q) url.set("q", q);
  if (form) url.set("form", form);
  function change(n) {
    url.set("page", String(n));
    navigate("medicines?" + url);
  }
  return (
    <Page title="Medicine catalog">
      <Finder initial={q} />
      <Loader path="medicines/categories">
        {(cats) => (
          <select
            className="my-4"
            aria-label="Medicine category"
            value={params.get("category") || ""}
            onChange={(e) => {
              url.set("category", e.target.value);
              change(1);
            }}
          >
            <option value="">All categories</option>
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
      </Loader>
      <div className="popular mb-8">
        {["All", "Tablet", "Capsule", "Syrup"].map((x) => (
          <a
            className={(form || "All") === x && !q ? "chosen" : ""}
            key={x}
            href={x === "All" ? "#medicines" : "#medicines?form=" + x}
          >
            {x}
          </a>
        ))}
      </div>
      <Loader path={"medicines?" + url}>
        {({ items }) => (
          <>
            {!items.length ? (
              <p>
                No medicines found. Try a different search or{" "}
                <a className="link" href="#contact">
                  contact the pharmacy
                </a>
                .
              </p>
            ) : (
              <div className="grid gap-5 md:grid-cols-3">
                {items.map((m) => (
                  <a className="card" key={m._id} href={"#product/" + m._id}>
                    {m.imageUrl ? (
                      <img
                        src={m.imageUrl}
                        referrerPolicy="no-referrer"
                        alt=""
                        className="h-24 object-contain"
                      />
                    ) : (
                      <i>
                        <Pill />
                      </i>
                    )}
                    <h3>{m.name}</h3>
                    <p>
                      {m.strength} · {m.form}
                    </p>
                    <p>{m.manufacturer}</p>
                  </a>
                ))}
              </div>
            )}
            <div className="my-8 flex gap-6">
              {page > 1 && (
                <button className="link" onClick={() => change(page - 1)}>
                  Previous
                </button>
              )}
              {items.length === 12 && (
                <button className="link" onClick={() => change(page + 1)}>
                  Next <ChevronRight />
                </button>
              )}
            </div>
          </>
        )}
      </Loader>
    </Page>
  );
}
