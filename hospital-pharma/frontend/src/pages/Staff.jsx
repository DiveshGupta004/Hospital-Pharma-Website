import StaffBoundary from "../components/StaffBoundary.jsx";
import { lazy, Suspense } from "react";
import { useAuth } from "../context/AuthContext";
import MainLayout from "../layouts/MainLayout";
import Login from "./Login";
const AdminLayout = lazy(() => import("../layouts/AdminLayout"));
export default function Staff({ site, setSite, section, alerts }) {
  const { session, logout } = useAuth();
  if (!session)
    return (
      <MainLayout site={site} page="staff">
        <Login />
      </MainLayout>
    );
  return (
    <StaffBoundary logout={logout}>
      <Suspense fallback={<p role="status">Opening workspace…</p>}>
        <AdminLayout
          section={section}
          site={site}
          setSite={setSite}
          alerts={alerts}
        />
      </Suspense>
    </StaffBoundary>
  );
}
