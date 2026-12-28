export default function VisitorInfo({ site }) {
  return (
    <section className="wrap section care">
      <div className="portalBanner">
        <div>
          <small>PATIENT SERVICES</small>
          <h2>Keep track of your care</h2>
          <p>
            Submit a prescription for review, request a refill or download an
            invoice.
          </p>
        </div>
        <a className="btn" href="#patient">
          My pharmacy →
        </a>
      </div>
      {site.profiles?.length > 0 && (
        <>
          <h2>Meet the team</h2>
          <div className="careGrid">
            {site.profiles.map((p, i) => (
              <article key={i} className="card">
                {p.imageUrl && (
                  <img
                    referrerPolicy="no-referrer"
                    src={p.imageUrl}
                    className="size-20 rounded-full object-cover"
                    alt=""
                  />
                )}
                <h3>{p.name}</h3>
                {p.title}
              </article>
            ))}
          </div>
        </>
      )}
      {site.gallery?.length > 0 && (
        <>
          <h2>Inside the hospital</h2>
          <div className="careGrid">
            {site.gallery.map((src, i) => (
              <img
                alt={"Hospital gallery " + (i + 1)}
                className="w-full h-56 object-cover rounded-xl"
                key={i}
                loading="lazy"
                referrerPolicy="no-referrer"
                src={src}
              />
            ))}
          </div>
        </>
      )}
      {site.testimonials?.length > 0 && (
        <>
          <h2>Patient feedback</h2>
          {site.testimonials.map((x, i) => (
            <blockquote key={i} className="card">
              {x}
            </blockquote>
          ))}
        </>
      )}
      <div className="careGrid">
        <div>
          <h2>Common questions</h2>
          {[
            [
              "How can I request a refill?",
              "Open the patient portal, find your purchase, and select Request refill. The pharmacy will review it before dispensing.",
            ],
            [
              "Is a medicine available today?",
              "Open a medicine to check the latest stock indicator. Contact the pharmacy to confirm before travelling.",
            ],
            [
              "How do I get a copy of my invoice?",
              "Show your patient ID at checkout. Linked purchases appear in your portal with a PDF download.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <aside className="card">
          <h3>Visiting the pharmacy</h3>
          <p>{site.hours}</p>
          {site.address ? (
            <a
              className="link"
              href={
                "https://www.google.com/maps/search/?api=1&query=" +
                encodeURIComponent(site.address)
              }
              target="_blank"
              rel="noreferrer"
            >
              {site.address} · Open Google Maps ↗
            </a>
          ) : (
            <a className="link" href="#contact">
              Contact the pharmacy →
            </a>
          )}
          <h3 className="mt-6">Emergency help</h3>
          {site.emergency && (
            <a className="link" href={"tel:" + site.emergency}>
              {site.emergency}
            </a>
          )}
          <p>
            For a medical emergency, call local emergency services immediately.
            Portal requests are not monitored for urgent care.
          </p>
        </aside>
      </div>
    </section>
  );
}
