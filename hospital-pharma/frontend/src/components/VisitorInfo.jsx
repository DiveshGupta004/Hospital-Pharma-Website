import { t } from "../services/language";
export default function VisitorInfo({ site }) {
  return (
    <section className="wrap section care">
      <div className="flex flex-wrap gap-6 mb-6">
        <a className="link" href="#categories">
          {t("Medicine categories", "दवा श्रेणियाँ")} →
        </a>
        <a className="link" href="#prescriptions">
          {t("Prescription pickup", "दवा कैसे लें")} →
        </a>
        <a className="link" href="#contact">
          {t("Ask a pharmacist", "फार्मासिस्ट से पूछें")} →
        </a>
      </div>
      <div className="portalBanner">
        <div>
          <small>{t("PATIENT SERVICES", "रोगी सेवाएँ")}</small>
          <h2>{t("Manage your prescriptions", "अपने पर्चे और दवाएँ देखें")}</h2>
          <p>
            {t(
              "Submit a prescription for review, request a refill or download an invoice.",
              "पर्चा भेजें, दवा फिर से माँगें या बिल डाउनलोड करें।",
            )}
          </p>
        </div>
        <a className="btn" href="#patient">
          {t("My pharmacy", "मेरी फार्मेसी")} →
        </a>
      </div>
      {site.testimonials?.length > 0 && (
        <>
          <h2>{t("Patient feedback", "रोगियों की राय")}</h2>
          {site.testimonials.map((x, i) => (
            <blockquote key={i} className="card">
              {x}
            </blockquote>
          ))}
        </>
      )}
      <div className="careGrid">
        <div>
          <h2>{t("Common questions", "आम सवाल")}</h2>
          {[
            [
              t("How can I request a refill?", "दवा फिर कैसे माँगें?"),
              t(
                "Open the patient portal, find your purchase, and select Request refill. The pharmacy will review it before dispensing.",
                "रोगी पोर्टल में अपनी खरीद पर Request refill चुनें। दवा देने से पहले फार्मेसी जाँच करेगी।",
              ),
            ],
            [
              t("Is a medicine available today?", "क्या दवा आज उपलब्ध है?"),
              t(
                "Open a medicine to check the latest stock indicator. Contact the pharmacy to confirm before travelling.",
                "दवा का पेज देखें और आने से पहले फार्मेसी से पुष्टि करें।",
              ),
            ],
            [
              t("How do I get a copy of my invoice?", "बिल की प्रति कैसे मिलेगी?"),
              t(
                "Show your patient ID at checkout. Linked purchases appear in your portal with a PDF download.",
                "खरीदते समय रोगी आईडी दिखाएँ। पोर्टल में बिल का पीडीएफ डाउनलोड कर सकते हैं।",
              ),
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <aside className="card">
          <h3>{t("Visiting the pharmacy", "फार्मेसी का पता")}</h3>
          <p>{site.hours}</p>
          {site.address ? (
            <a
              className="link"
              href={
                "https://www.google.com/maps/search/?api=1&query=" +
                encodeURIComponent(site.address)
              }
              target="_blank"
              rel="noreferrer"
            >
              {site.address} · {t("Open Google Maps", "गूगल मैप्स खोलें")} ↗
            </a>
          ) : (
            <a className="link" href="#contact">
              {t("Contact the pharmacy", "फार्मेसी से संपर्क करें")} →
            </a>
          )}
          <h3 className="mt-6">{t("Emergency help", "आपातकालीन सहायता")}</h3>
          {site.emergency && (
            <a className="link" href={"tel:" + site.emergency}>
              {site.emergency}
            </a>
          )}
          <p>
            {t(
              "For a medical emergency, call local emergency services immediately. Portal requests are not monitored for urgent care.",
              "आपात स्थिति में तुरंत स्थानीय आपातकालीन सेवा को कॉल करें। पोर्टल अनुरोधों पर तत्काल कार्रवाई नहीं होती।",
            )}
          </p>
        </aside>
      </div>
    </section>
  );
}
