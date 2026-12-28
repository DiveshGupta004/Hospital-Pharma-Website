import { Pill, ChevronRight } from "lucide-react";
import { navigate } from "../services/navigation";
import { t } from "../services/language";
import { money } from "../services/portal";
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
  for (const k of ["minPrice", "maxPrice"])
    if (params.get(k)) url.set(k, params.get(k));
  if (q) url.set("q", q);
  if (form) url.set("form", form);
  function change(n) {
    url.set("page", String(n));
    navigate("medicines?" + url);
  }
  return (
    <Page title={params.get("category") || t("Medicine catalog", "दवा सूची")}>
      <Finder initial={q} />
      <form
        className="my-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          for (const [k, v] of d)
            if (v) url.set(k, String(Math.round(Number(v) * 100)));
            else url.delete(k);
          change(1);
        }}
      >
        {["minPrice", "maxPrice"].map((k, i) => (
          <label key={k}>
            {i ? t("Maximum ₹", "अधिकतम ₹") : t("Minimum ₹", "न्यूनतम ₹")}
            <input
              type="number"
              min="0"
              max="1000000"
              step="0.01"
              name={k}
              defaultValue={params.has(k) ? Number(params.get(k)) / 100 : ""}
            />
          </label>
        ))}
        <button className="btn">{t("Apply", "लागू करें")}</button>
        <a className="link" href="#categories">
          {t("Browse categories", "श्रेणियाँ देखें")}
        </a>
      </form>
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
            <option value="">{t("All categories", "सभी श्रेणियाँ")}</option>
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
                {t(
                  "No medicines found. Try a different search or",
                  "कोई दवा नहीं मिली। फिर से खोजें या",
                )}{" "}
                <a className="link" href="#contact">
                  {t("contact the pharmacy", "फार्मेसी से संपर्क करें")}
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
                    {m.priceMinor > 0 && <strong>{money(m.priceMinor)}</strong>}
                  </a>
                ))}
              </div>
            )}
            <div className="my-8 flex gap-6">
              {page > 1 && (
                <button className="link" onClick={() => change(page - 1)}>
                  {t("Previous", "पिछला")}
                </button>
              )}
              {items.length === 12 && (
                <button className="link" onClick={() => change(page + 1)}>
                  {t("Next", "अगला")} <ChevronRight />
                </button>
              )}
            </div>
          </>
        )}
      </Loader>
    </Page>
  );
}
