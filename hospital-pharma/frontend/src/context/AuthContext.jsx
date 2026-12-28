import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../services/api";
import { navigate } from "../services/navigation";
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  useEffect(() => {
    function expire(event) {
      if (session && event.detail === session.token) setSession(null);
    }
    window.addEventListener("session-expired", expire);
    return () => window.removeEventListener("session-expired", expire);
  }, [session]);
  async function login(credentials) {
    setSession(await api("auth/login", credentials));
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
      setSession(null);
      navigate("home");
    }
  }
  return (
    <AuthContext.Provider value={{ session, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
