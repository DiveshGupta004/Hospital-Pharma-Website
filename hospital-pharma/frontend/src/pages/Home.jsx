import VisitorInfo from "../components/VisitorInfo";
import illustration from "../assets/pharmacy.svg";
import Finder from "../components/Finder";
import Services from "../components/Services";

export default function Home({ site }) {
  return (
    <>
      <section className="hero">
        <div className="wrap heroInner">
          <div className="intro">
            <div className="eyebrow">
              <span /> Hospital pharmacy
            </div>
            <h1>
              Your medicines,
              <br />
              <em>within reach.</em>
            </h1>
            <p>
              Search our medicine catalog, explore pharmacy services and get in
              touch with our team.
            </p>
            <Finder />
            <div className="popular">
              Quick search{" "}
              {["Tablets", "Capsules", "Syrups"].map((form) => (
                <a key={form} href={"#medicines?form=" + form.slice(0, -1)}>
                  {form}
                </a>
              ))}
            </div>
          </div>
          <img
            src={illustration}
            alt="Pharmacist holding a medicine bottle and a tablet"
            className="heroArt"
          />
        </div>
      </section>
      <Services site={site} />
      <VisitorInfo site={site} />
      {site.announcements?.length > 0 && (
        <section className="wrap section">
          <h2>Announcements</h2>
          {site.announcements.map((a, i) => (
            <p key={i}>{a}</p>
          ))}
        </section>
      )}
    </>
  );
}
