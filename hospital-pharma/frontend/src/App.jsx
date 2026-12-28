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
import Explore from "./pages/Explore";
import { t, hindi } from "./services/language";

function CurrentPage({ page, query, site }) {
  if (page.startsWith("product/")) return <Product id={page.split("/")[1]} />;
  switch (page) {
    case "team":
    case "gallery":
    case "categories":
      return <Explore page={page} site={site} />;
    case "category":
    case "medicines":
      return <Catalog query={query} />;
    case "patient":
      return <Patient />;
    case "about":
      return <About site={site} />;
    case "prescriptions":
      return <Prescriptions site={site} />;
    case "contact":
      return <Contact site={site} />;
    case "recovery":
      return <Recovery />;
    case "home":
    case "services":
      return <Home site={site} />;
    default:
      return (
        <section className="wrap section">
          <h1>404</h1>
          <h2>{t("Page not found", "पेज नहीं मिला")}</h2>
          <a href="#home" className="btn">
            {t("Go home", "मुखपृष्ठ")}
          </a>
        </section>
      );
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
  useEffect(() => {
    document.documentElement.lang = hindi ? "hi" : "en";
  }, [staffPage]);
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
