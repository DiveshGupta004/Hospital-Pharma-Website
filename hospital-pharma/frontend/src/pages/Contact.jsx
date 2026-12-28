import Page from "../components/Page";
import SubmitForm from "../components/SubmitForm";
import ContactInfo from "../components/ContactInfo";
import { api } from "../services/api";
export default function Contact({ site }) {
  return (
    <Page title="Contact the pharmacy">
      <div className="grid gap-9 md:grid-cols-2">
        <SubmitForm
          action={(data) => api("enquiries", data)}
          label="Send enquiry"
          success="Your enquiry has been received."
        >
          <label>
            Name
            <input name="name" maxLength={100} required />
          </label>
          <label>
            Email
            <input type="email" name="email" autoComplete="email" required />
          </label>
          <label>
            General enquiry
            <textarea name="message" rows="4" maxLength={1000} required />
          </label>
        </SubmitForm>
        <aside>
          <h3>{site.hospital || "Carewell Hospital Pharmacy"}</h3>
          <ContactInfo site={site} />
          <p>
            For general questions only. Please leave out patient information and
            prescription details. For emergencies, call your local emergency
            number.
          </p>
        </aside>
      </div>
    </Page>
  );
}
