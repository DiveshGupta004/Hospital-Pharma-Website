import { ui } from "../services/labels";
import { useState as useVisibility } from "react";
import { ShieldCheck } from "lucide-react";
import Page from "../components/Page";
import SubmitForm from "../components/SubmitForm";
import { useAuth } from "../context/AuthContext";
export default function Login() {
  const [visible, reveal] = useVisibility(false);
  const { login } = useAuth();
  return (
    <Page title={ui("Staff login")}>
      <div className="grid gap-9 md:grid-cols-2">
        <SubmitForm action={login} label={ui("Sign in")}>
          <label>
            {ui("Email")}{" "}
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <label>
            {ui("Password")}{" "}
            <input
              type={visible ? "text" : "password"}
              name="password"
              autoComplete="current-password"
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
        <aside>
          <ShieldCheck />
          <h3>{ui("Staff access")}</h3>
          <p>
            {ui(
              "Use your administrator or pharmacist account. For password help, contact your administrator.",
            )}{" "}
          </p>
          <a className="link mt-5" href="#recovery">
            {ui("Forgot your password?")}{" "}
          </a>
        </aside>
      </div>
    </Page>
  );
}
