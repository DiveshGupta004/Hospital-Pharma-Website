import { ui } from "../services/labels";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
export default function MainLayout({ page, site, children }) {
  return (
    <>
      <a
        className="jump"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main").focus();
        }}
      >
        {ui("Skip to content")}
      </a>
      <Navbar key={page} page={page} site={site} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer site={site} />
    </>
  );
}
