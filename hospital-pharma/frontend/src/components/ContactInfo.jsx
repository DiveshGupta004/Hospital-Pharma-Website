import { Clock, MapPin, Phone, Mail } from "lucide-react";

export default function ContactInfo({ site }) {
  return (
    <div className="grid gap-4 my-5">
      {[
        [Clock, site.hours],
        [MapPin, site.address],
        [Mail, site.email],
        [Phone, site.phone],
      ].map(
        ([I, value], i) =>
          value && (
            <div className="flex gap-3" key={i}>
              <I size={20} />
              {value}
            </div>
          ),
      )}
    </div>
  );
}
