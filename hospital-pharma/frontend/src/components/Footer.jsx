import { t } from "../services/language";
import Logo from "./Logo";

export default function Footer({ site }) {
  return (
    <footer>
      <div className="wrap flex flex-wrap items-center justify-between gap-6">
        <Logo site={site} />
        <a href="#categories">{t("Categories", "श्रेणियाँ")}</a>
        <a href="#about">{t("About the pharmacy", "फार्मेसी के बारे में")}</a>
        {!!site.profiles?.length && (
          <a href="#team">{t("Pharmacy team", "फार्मेसी टीम")}</a>
        )}
        {!!site.gallery?.length && (
          <a href="#gallery">{t("Pharmacy photos", "फार्मेसी की तस्वीरें")}</a>
        )}
        <a href="#contact">{t("Contact pharmacy", "संपर्क")}</a>
        <a href="#medicines">{t("Medicine catalog", "दवा सूची")}</a>
      </div>
    </footer>
  );
}
