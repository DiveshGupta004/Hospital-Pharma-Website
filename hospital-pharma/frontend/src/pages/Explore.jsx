import { useRef, useState } from "react";
import Page from "../components/Page";
import Loader from "../components/Loader";
import { t } from "../services/language";
export default function Explore({ page, site }) {
  const dialog = useRef(),
    [image, select] = useState("");
  if (page === "categories")
    return (
      <Page title={t("Medicine categories", "दवा श्रेणियाँ")}>
        <Loader path="medicines/categories">
          {(cats) => (
            <div className="careGrid">
              {!cats.length && t("No categories yet.", "अभी कोई श्रेणी नहीं है।")}
              {cats.filter(Boolean).map((c) => (
                <a
                  className="card link"
                  key={c}
                  href={"#category?category=" + encodeURIComponent(c)}
                >
                  {c} →
                </a>
              ))}
            </div>
          )}
        </Loader>
      </Page>
    );
  if (page === "team")
    return (
      <Page title={t("Pharmacy team", "फार्मेसी टीम")}>
        <div className="careGrid">
          {!site.profiles?.length &&
            t("No profiles published yet.", "अभी कोई प्रोफ़ाइल नहीं है।")}
          {site.profiles?.map((p, i) => (
            <article className="card" key={i}>
              {p.imageUrl && (
                <img
                  width="120"
                  alt=""
                  referrerPolicy="no-referrer"
                  src={p.imageUrl}
                />
              )}
              <h3>{p.name}</h3>
              {p.title}
            </article>
          ))}
        </div>
      </Page>
    );
  return (
    <Page title={t("Inside the pharmacy", "फार्मेसी की तस्वीरें")}>
      <div className="careGrid">
        {!site.gallery?.length &&
          t("No photos published yet.", "अभी कोई तस्वीर नहीं है।")}
        {site.gallery?.map((src, i) => (
          <button
            key={i}
            onClick={() => {
              select(src);
              dialog.current.showModal();
            }}
          >
            <img
              className="w-full h-56 rounded-xl object-cover"
              alt={t("View photo ", "तस्वीर देखें ") + (i + 1)}
              src={src}
              referrerPolicy="no-referrer"
            />
          </button>
        ))}
      </div>
      <dialog
        className="lightbox"
        ref={dialog}
        aria-label={t("Photo", "तस्वीर")}
      >
        <button className="btn" onClick={() => dialog.current.close()}>
          {t("Close", "बंद करें")}
        </button>
        {image && (
          <img
            referrerPolicy="no-referrer"
            style={{ maxHeight: "75vh" }}
            src={image}
            alt={t("Pharmacy", "फार्मेसी")}
          />
        )}
      </dialog>
    </Page>
  );
}
