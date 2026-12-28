import { t } from "../services/language";
import { ArrowLeft } from "lucide-react";

export default function Page({ title, children }) {
  return (
    <section className="wrap section">
      <a className="link mb-7" href="#home">
        <ArrowLeft size={17} /> {t("Home", "मुखपृष्ठ")}
      </a>
      <h2 className="mb-7">{title}</h2>
      {children}
    </section>
  );
}
