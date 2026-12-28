import { held } from "../services/held";
import { forgetSelection } from "../services/exchange";
import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../services/api";
import { navigate } from "../services/navigation";
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  useEffect(() => {
    let live = true;
    if (sessionStorage.getItem("staffLogin"))
      api("auth/me", null, "cookie")
        .then((staff) => {
          if (live) setSession((prev) => prev || { staff, token: "cookie" });
        })
        .catch((e) => {
          if (live && e.message.includes("Sign in")) {
            held.clear();
            sessionStorage.removeItem("staffLogin");
          }
        });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    function expire(event) {
      if (session && event.detail === session.token) {
        held.clear();
        forgetSelection();
        setSession(null);
      }
    }
    window.addEventListener("session-expired", expire);
    return () => window.removeEventListener("session-expired", expire);
  }, [session]);
  async function login(credentials) {
    const result = await api("auth/login", credentials);
    setSession(result);
    sessionStorage.setItem("staffLogin", "1");
    navigate("staff");
  }
  async function logout() {
    try {
      await api("auth/logout", {}, session.token);
    } catch {
      alert(
        "The server could not confirm logout. The local session has been cleared.",
      );
    } finally {
      {
        held.clear();
        forgetSelection();
        setSession(null);
      }
      sessionStorage.removeItem("staffLogin");
      navigate("home");
    }
  }
  return (
    <AuthContext.Provider value={{ session, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
