import { useState, useEffect } from "react";
import MainLayout from "./layouts/MainLayout";
import { api } from "./services/api";
import Patient from "./pages/Patient";
import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import Product from "./pages/Product";
import About from "./pages/About";
import Prescriptions from "./pages/Prescriptions";
import Contact from "./pages/Contact";
import Staff from "./pages/Staff";
import Recovery from "./pages/Recovery";
import "./App.css";

function CurrentPage({ page, query, site }) {
  if (page.startsWith("product/")) return <Product id={page.split("/")[1]} />;
  switch (page) {
    case "medicines":
      return <Catalog query={query} />;
    case "patient":
      return <Patient />;
    case "about":
      return <About site={site} />;
    case "prescriptions":
      return <Prescriptions />;
    case "contact":
      return <Contact site={site} />;
    case "recovery":
      return <Recovery />;
    default:
      return <Home site={site} />;
  }
}
export default function App() {
  const [route, setRoute] = useState(location.hash);
  const [site, setSite] = useState({});
  const [path, query] = route.slice(1).split("?");
  const page = path || "home";
  const staffPage = page === "staff" || page.startsWith("staff/");
  useEffect(() => {
    api("content")
      .then(setSite)
      .catch(() => setSite({}));
    function change() {
      setRoute(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (page === "services")
      document.getElementById("services")?.scrollIntoView();
  }, [page]);
  if (staffPage)
    return (
      <Staff
        site={site}
        setSite={setSite}
        section={page.split("/")[1]}
        alerts={query}
      />
    );
  return (
    <MainLayout site={site} page={page}>
      <CurrentPage key={route} page={page} query={query} site={site} />
    </MainLayout>
  );
}
