import { t } from "../services/language";
import {
  ArrowRight,
  Pill,
  MessageCircle,
  ClipboardList,
  ArrowUpRight,
} from "lucide-react";

export default function Services({ site }) {
  const cards = [
    [
      Pill,
      t("Medicine catalog", "दवा सूची"),
      t(
        "Search by name and check the strength and form.",
        "नाम से दवा खोजें और उसकी मात्रा और रूप देखें।",
      ),
      "medicines",
    ],
    [
      ClipboardList,
      t("Prescription support", "पर्चे से जुड़ी सहायता"),
      t(
        "Learn what to bring when collecting a prescription.",
        "जानें कि दवा लेने के लिए क्या लाना है।",
      ),
      "prescriptions",
    ],
    [
      MessageCircle,
      t("Ask a pharmacist", "फार्मासिस्ट से पूछें"),
      t(
        "Send a general enquiry to our pharmacy team.",
        "फार्मेसी की टीम को अपना सवाल भेजें।",
      ),
      "contact",
    ],
  ];
  return (
    <section className="wrap section" id="services">
      <div className="line">
        <h2>{t("Pharmacy services", "फार्मेसी सेवाएँ")}</h2>
        <a href="#about">
          {t("About our pharmacy", "हमारी फार्मेसी")} <ArrowRight size={18} />
        </a>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {cards.map(([Icon, title, detail, url], i) => (
          <a href={"#" + url} className={"card tone" + i} key={title}>
            <div className="line">
              <i>
                <Icon />
              </i>
              <ArrowUpRight size={21} />
            </div>
            <h3>{title}</h3>
            <p>{detail}</p>
          </a>
        ))}
      </div>
      {site.services?.length > 0 && (
        <div className="mt-7 flex gap-3 flex-wrap">
          {site.services.map((s, i) => (
            <span className="tag" key={i}>
              {s}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
