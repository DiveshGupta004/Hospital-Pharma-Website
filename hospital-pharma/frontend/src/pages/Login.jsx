import { ShieldCheck } from "lucide-react";
import Page from "../components/Page";
import SubmitForm from "../components/SubmitForm";
import { useAuth } from "../context/AuthContext";
export default function Login() {
  const { login } = useAuth();
  return (
    <Page title="Staff login">
      <div className="grid gap-9 md:grid-cols-2">
        <SubmitForm action={login} label="Sign in">
          <label>
            Email
            <input type="email" name="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              minLength={12}
              required
            />
          </label>
        </SubmitForm>
        <aside>
          <ShieldCheck />
          <h3>Staff access</h3>
          <p>
            Use your administrator or pharmacist account. For password help,
            contact your administrator.
          </p>
          <a className="link mt-5" href="#recovery">
            Forgot your password?
          </a>
        </aside>
      </div>
    </Page>
  );
}
