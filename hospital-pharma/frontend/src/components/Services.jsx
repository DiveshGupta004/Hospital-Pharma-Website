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
      "Medicine catalog",
      "Search by name and check the strength and form.",
      "medicines",
    ],
    [
      ClipboardList,
      "Prescription support",
      "Learn what to bring when collecting a prescription.",
      "prescriptions",
    ],
    [
      MessageCircle,
      "Ask a pharmacist",
      "Send a general enquiry to our pharmacy team.",
      "contact",
    ],
  ];
  return (
    <section className="wrap section" id="services">
      <div className="line">
        <h2>Pharmacy services</h2>
        <a href="#about">
          About our pharmacy <ArrowRight size={18} />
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
