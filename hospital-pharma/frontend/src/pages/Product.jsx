import { ArrowRight } from "lucide-react";
import Page from "../components/Page";
import Loader from "../components/Loader";

export default function Product({ id }) {
  return (
    <Page title="Medicine details">
      <Loader path={"medicines/" + id}>
        {(m) => (
          <div className="panel">
            {m.imageUrl && (
              <img
                src={m.imageUrl}
                alt={m.name}
                referrerPolicy="no-referrer"
                className="max-h-48"
              />
            )}
            <h3>{m.name}</h3>
            <p>
              {m.strength} · {m.form} · {m.manufacturer}
            </p>
            <p>
              {m.available
                ? "Available stock recorded"
                : "No available stock recorded"}
            </p>
            <p>{m.description}</p>
            {m.priceMinor > 0 && (
              <strong>
                {new Intl.NumberFormat("en", {
                  style: "currency",
                  currency: import.meta.env.VITE_CURRENCY || "USD",
                }).format(m.priceMinor / 100)}
              </strong>
            )}
            <p>
              Contact the pharmacy to confirm availability. Consult your
              clinician before taking any medicine.
            </p>
            <a className="link" href="#contact">
              Contact pharmacy <ArrowRight />
            </a>
          </div>
        )}
      </Loader>
    </Page>
  );
}
