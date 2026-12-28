import Page from "../components/Page";
import SubmitForm from "../components/SubmitForm";
import { api } from "../services/api";
export default function Recovery() {
  return (
    <Page title="Pharmacist password recovery">
      <div className="grid gap-6 md:grid-cols-2">
        <SubmitForm
          action={(d) => api("auth/forgot-password", d)}
          label="Request reset"
          success="Contact your administrator for identity verification and a private code."
        >
          <label>
            Account email
            <input type="email" required name="email" />
          </label>
        </SubmitForm>
        <SubmitForm
          action={(d) => api("auth/reset-password", d)}
          label="Reset password"
          success="Password updated. You can sign in now."
        >
          <label>
            Single-use code
            <input name="token" required />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              name="newPassword"
              minLength={12}
              required
            />
          </label>
        </SubmitForm>
      </div>
      <a className="link mt-6" href="#staff">
        Back to login
      </a>
    </Page>
  );
}
