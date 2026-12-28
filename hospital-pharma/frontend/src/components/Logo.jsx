import { Activity } from "lucide-react";

export default function Logo({ site }) {
  return (
    <a className="logo" href="#home">
      <span>
        <Activity size={30} strokeWidth={2.6} />
      </span>
      <div>
        {site.hospital || "Carewell"}
        <small>Hospital Pharmacy</small>
      </div>
    </a>
  );
}
