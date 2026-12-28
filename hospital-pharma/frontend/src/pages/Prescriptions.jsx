import { t } from "../services/language";
import { ArrowRight } from "lucide-react";
import ContactInfo from "../components/ContactInfo";
import Page from "../components/Page";

export default function Prescriptions({ site }) {
  return (
    <Page title={t("Prescription support", "पर्चे से जुड़ी सहायता")}>
      <div className="grid gap-5 md:grid-cols-2">
        <section className="card">
          <h3>{t("Send a prescription", "पर्चा भेजें")}</h3>
          <p>
            {t(
              "Sign in to My pharmacy and upload a clear photo of each prescription. Check Requests for the pharmacist’s decision.",
              "मेरी फार्मेसी में साइन इन करें और हर पर्चे की साफ़ तस्वीर भेजें। फार्मासिस्ट का निर्णय Requests में देखें।",
            )}
          </p>
          <a className="btn mt-6" href="#patient">
            {t("Open patient portal", "रोगी पोर्टल खोलें")}
          </a>
        </section>
        <section className="card">
          <h3>{t("Request a refill", "दोबारा दवा माँगें")}</h3>
          <p>
            {t(
              "Show your patient ID at checkout to link your purchase. Later, open Purchases and select Request refill beside the original invoice.",
              "बिल बनवाते समय रोगी आईडी दिखाएँ। बाद में Purchases में उस बिल के पास Request refill चुनें।",
            )}
          </p>
          <a className="link mt-6" href="#patient">
            {t("View purchases", "अपनी खरीद देखें")} <ArrowRight />
          </a>
        </section>
      </div>
      <h3 className="mt-6">{t("Before pickup", "दवा लेने से पहले")}</h3>
      <p>
        {t(
          "Approval does not reserve stock. Confirm availability with the pharmacy before travelling.",
          "मंज़ूरी मिलने पर दवा आरक्षित नहीं होती। आने से पहले फार्मेसी से उपलब्धता की पुष्टि करें।",
        )}
      </p>
      <p>
        {t(
          "Bring your current prescription, identification and a list of medicines you take. Check with the pharmacy about required documents before your visit.",
          "वर्तमान पर्चा, पहचान पत्र और अपनी दवाओं की सूची लाएँ। आने से पहले ज़रूरी दस्तावेज़ों की पुष्टि कर लें।",
        )}
      </p>
      <ContactInfo site={site} />
      <a className="link mt-6" href="#contact">
        {t("Contact the pharmacy", "फार्मेसी से संपर्क करें")} <ArrowRight />
      </a>
    </Page>
  );
}
