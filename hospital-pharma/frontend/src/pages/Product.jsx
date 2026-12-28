import { t } from "../services/language";
import { ArrowRight } from "lucide-react";
import Page from "../components/Page";
import Loader from "../components/Loader";

export default function Product({ id }) {
  return (
    <Page title={t("Medicine details", "दवा का विवरण")}>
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
                ? t("Available stock recorded", "स्टॉक उपलब्ध है")
                : t("No available stock recorded", "स्टॉक उपलब्ध नहीं है")}
            </p>
            <p>{m.description}</p>
            {m.priceMinor > 0 && (
              <strong>
                {new Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                }).format(m.priceMinor / 100)}
              </strong>
            )}
            <p>
              {t(
                "Contact the pharmacy to confirm availability. Consult your clinician before taking any medicine.",
                "उपलब्धता की पुष्टि फार्मेसी से करें। दवा लेने से पहले अपने डॉक्टर से सलाह लें।",
              )}
            </p>
            <a className="link" href="#contact">
              {t("Contact pharmacy", "फार्मेसी से संपर्क करें")} <ArrowRight />
            </a>
          </div>
        )}
      </Loader>
    </Page>
  );
}
