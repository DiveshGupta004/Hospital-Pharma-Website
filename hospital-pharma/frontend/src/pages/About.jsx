import { t } from "../services/language";
import Services from "../components/Services";
import Page from "../components/Page";
import ContactInfo from "../components/ContactInfo";

export default function About({ site }) {
  return (
    <Page title={t("About ", "परिचय · ") + (site.hospital || "Carewell")}>
      <p>
        {t(
          "Our hospital pharmacy connects patients and caregivers with medicine information and pharmacy support. Browse our catalog before your visit or ask the team a general question.",
          "यहाँ रोगियों और देखभाल करने वालों को दवाओं की जानकारी और सहायता मिलती है। आने से पहले दवा सूची देखें या हमारी टीम से पूछें।",
        )}
      </p>
      <ContactInfo site={site} />
      {site.profiles?.map((p, i) => (
        <div className="card" key={i}>
          {p.imageUrl && (
            <img
              className="size-20 object-cover rounded-full"
              src={p.imageUrl}
              alt=""
            />
          )}
          <h3>{p.name}</h3>
          {p.title}
        </div>
      ))}
      <Services site={site} />
    </Page>
  );
}
