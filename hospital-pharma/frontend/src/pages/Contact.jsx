import { t } from "../services/language";
import Page from "../components/Page";
import SubmitForm from "../components/SubmitForm";
import ContactInfo from "../components/ContactInfo";
import { api } from "../services/api";
export default function Contact({ site }) {
  return (
    <Page title={t("Contact the pharmacy", "फार्मेसी से संपर्क करें")}>
      <div className="grid gap-9 md:grid-cols-2">
        <SubmitForm
          action={(data) => api("enquiries", data)}
          label={t("Send enquiry", "सवाल भेजें")}
          success={t("Your enquiry has been received.", "आपका सवाल मिल गया है।")}
        >
          <label>
            {t("Name", "नाम")}
            <input name="name" maxLength={100} required />
          </label>
          <label>
            {t("Email", "ईमेल")}
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label>
            {t("General enquiry", "सामान्य सवाल")}
            <textarea name="message" rows="4" maxLength={1000} required />
          </label>
        </SubmitForm>
        <aside>
          <h3>{site.hospital || "Carewell Hospital Pharmacy"}</h3>
          <ContactInfo site={site} />
          <p>
            {t(
              "For general questions only. Please leave out patient information and prescription details. For emergencies, call your local emergency number.",
              "केवल सामान्य सवाल पूछें। रोगी और पर्चे की जानकारी न दें। आपात स्थिति में स्थानीय आपातकालीन नंबर पर कॉल करें।",
            )}
          </p>
        </aside>
      </div>
    </Page>
  );
}
