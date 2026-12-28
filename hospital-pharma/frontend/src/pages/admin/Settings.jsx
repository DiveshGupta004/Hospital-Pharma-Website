import { Series } from "../../pharmaPlus/Directory.jsx";
import { ui } from "../../services/labels";
import { upload } from "../../services/files";
import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
export default function Settings() {
  const {
      data: { content },
      send,
      token,
      notify,
    } = usePortal(),
    [profiles, set] = useState(content.profiles || []),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  async function save(e) {
    e.preventDefault();
    lock(true);
    fail("");
    const body = Object.fromEntries(new FormData(e.currentTarget));
    for (const k of ["announcements", "gallery", "testimonials", "services"])
      body[k] = body[k]
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean);
    for (const k in body) if (body[k] === "") delete body[k];
    body.profiles = profiles.map(({ name, title, imageUrl }) => ({
      name,
      title,
      ...(imageUrl && { imageUrl }),
    }));
    try {
      await send("content", body, "PUT");
    } catch (e) {
      fail(e.message);
    } finally {
      lock(false);
    }
  }
  return (
    <>
      {" "}
      <Series />
      <Heading
        title={ui("Website settings")}
        subtitle={ui("Published information is visible on the public website.")}
      />
      <label className="sheet padded">
        {ui("Pharmacy logo · PNG, JPEG or WebP")}{" "}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            try {
              await upload("care/logo", e.target.files[0], token);
              location.reload();
            } catch (err) {
              notify(err.message);
            }
          }}
        />
      </label>
      <form className="sheet padded" onSubmit={save}>
        <div className="fields">
          {[
            ["hospital", "Pharmacy name"],
            ["hours", "Pharmacy opening hours"],
            ["email", "Email"],
            ["phone", "Pharmacy phone"],
            ["address", "Pharmacy pickup address"],
            ["emergency", "Emergency phone"],
          ].map(([name, label]) => (
            <label key={name}>
              {ui(label)}
              <input
                name={name}
                defaultValue={content[name]}
                required={!!content[name]}
                type={name === "email" ? "email" : "text"}
              />
            </label>
          ))}
          {["services", "announcements", "gallery", "testimonials"].map((k) => (
            <label className="capitalize" key={k}>
              {ui(
                k === "gallery"
                  ? "Pharmacy photos · public HTTPS URLs"
                  : k === "testimonials"
                    ? "Testimonials · approved quotes only"
                    : k,
              )}{" "}
              {ui("(one per line)")}{" "}
              <textarea
                rows="4"
                name={k}
                defaultValue={content[k]?.join("\n")}
              />
            </label>
          ))}
        </div>
        <div className="row my-5">
          <h2>{ui("Public pharmacy team profiles")}</h2>
          <button type="button" onClick={() => set([...profiles, {}])}>
            {ui("Add pharmacy team member")}{" "}
          </button>
        </div>
        {profiles.map((p, i) => (
          <div key={i} className="fields mb-6">
            {[
              ["name", "Name"],
              ["title", "Professional title"],
              ["imageUrl", "Image URL (HTTPS)"],
            ].map(([k, l]) => (
              <label key={k}>
                {ui(l)}
                <input
                  type={k === "imageUrl" ? "url" : "text"}
                  required={k !== "imageUrl"}
                  value={p[k] || ""}
                  onChange={(e) =>
                    set(
                      profiles.map((x, j) =>
                        j === i ? { ...x, [k]: e.target.value } : x,
                      ),
                    )
                  }
                />
              </label>
            ))}
            <button
              className="warn"
              type="button"
              onClick={() => set(profiles.filter((_, j) => j !== i))}
            >
              {ui("Remove profile")}{" "}
            </button>
          </div>
        ))}
        {error && <p role="alert">{ui(error)}</p>}
        <button className="primary mt-5" disabled={busy}>
          {ui("Publish changes")}{" "}
        </button>
      </form>
    </>
  );
}
