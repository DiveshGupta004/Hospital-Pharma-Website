import Services from "../components/Services";
import Page from "../components/Page";
import ContactInfo from "../components/ContactInfo";

export default function About({ site }) {
  return (
    <Page title={"About " + (site.hospital || "Carewell")}>
      <p>
        Our hospital pharmacy connects patients and caregivers with medicine
        information and pharmacy support. Browse our catalog before your visit
        or ask the team a general question.
      </p>
      <ContactInfo site={site} />
      {site.profiles?.map((p, i) => (
        <div className="card" key={i}>
          {p.imageUrl && (
            <img
              className="size-20 object-cover rounded-full"
              src={p.imageUrl}
              alt=""
            />
          )}
          <h3>{p.name}</h3>
          {p.title}
        </div>
      ))}
      <Services site={site} />
    </Page>
  );
}
