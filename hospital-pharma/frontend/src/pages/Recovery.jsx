import { ui } from "../services/labels";
import { useState as useVisibility } from "react";
import Page from "../components/Page";
import SubmitForm from "../components/SubmitForm";
import { api } from "../services/api";
export default function Recovery() {
  const [visible, reveal] = useVisibility(false);
  return (
    <Page title={ui("Pharmacist password recovery")}>
      <div className="grid gap-6 md:grid-cols-2">
        <SubmitForm
          action={(d) => api("auth/forgot-password", d)}
          label={ui("Request reset")}
          success="Contact your administrator for identity verification and a private code."
        >
          <label>
            {ui("Account email")} <input type="email" required name="email" />
          </label>
        </SubmitForm>
        <SubmitForm
          action={(d) => api("auth/reset-password", d)}
          label={ui("Reset password")}
          success="Password updated. You can sign in now."
        >
          <label>
            {ui("Single-use code")} <input name="token" required />
          </label>
          <label>
            {ui("New password")}{" "}
            <input
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              name="newPassword"
              minLength={12}
              required
            />
          </label>
          <button
            type="button"
            className="link"
            aria-pressed={visible}
            onClick={() => reveal(!visible)}
          >
            {ui(visible ? "Hide" : "Show")} {ui("password")}{" "}
          </button>
        </SubmitForm>
      </div>
      <a className="link mt-6" href="#staff">
        {ui("Back to login")}{" "}
      </a>
    </Page>
  );
}
