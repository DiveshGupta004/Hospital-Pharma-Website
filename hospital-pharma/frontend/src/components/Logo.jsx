import { t } from "../services/language";
import { Activity } from "lucide-react";

export default function Logo({ site }) {
  return (
    <a className="logo" href="#home">
      <span>
        {site.logoUrl ? (
          <img src={site.logoUrl} alt="" width="40" height="40" />
        ) : (
          <Activity size={30} strokeWidth={2.6} />
        )}
      </span>
      <div>
        {site.hospital || "Carewell"}
        <small>{t("Hospital Pharmacy", "अस्पताल फार्मेसी")}</small>
      </div>
    </a>
  );
}
