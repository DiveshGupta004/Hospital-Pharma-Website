import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
export default function MainLayout({ page, site, children }) {
  return (
    <>
      <Navbar key={page} page={page} site={site} />
      <main>{children}</main>
      <Footer site={site} />
    </>
  );
}
