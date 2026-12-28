import { t } from "../services/language";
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
              <span /> {t("Hospital pharmacy", "अस्पताल फार्मेसी")}
            </div>
            <h1>
              {t("Find medicines.", "दवा खोजें,")}
              <br />
              <em>{t("Check stock.", "उपलब्धता देखें।")}</em>
            </h1>
            <p>
              {t(
                "Search by medicine name, send a prescription for review or request a refill before visiting the pharmacy.",
                "दवा के नाम से खोजें, जाँच के लिए पर्चा भेजें या फार्मेसी आने से पहले दोबारा दवा माँगें।",
              )}
            </p>
            <Finder />
            <div className="popular">
              {t("Quick search", "जल्दी खोजें")}{" "}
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
          <h2>{t("Announcements", "सूचनाएँ")}</h2>
          {site.announcements.map((a, i) => (
            <p key={i}>{a}</p>
          ))}
        </section>
      )}
    </>
  );
}
