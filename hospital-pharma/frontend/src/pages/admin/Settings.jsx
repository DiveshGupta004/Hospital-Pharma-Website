import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import Heading from "../../components/admin/Heading";
export default function Settings() {
  const {
      data: { content },
      send,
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
      <Heading
        title="Website settings"
        subtitle="Published information is visible on the public website."
      />
      <form className="sheet padded" onSubmit={save}>
        <div className="fields">
          {[
            ["hospital", "Hospital name"],
            ["hours", "Opening hours"],
            ["email", "Email"],
            ["phone", "Phone"],
            ["address", "Address"],
            ["emergency", "Emergency phone"],
          ].map(([name, label]) => (
            <label key={name}>
              {label}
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
              {k === "gallery"
                ? "Gallery · public HTTPS photo URLs"
                : k === "testimonials"
                  ? "Testimonials · approved quotes only"
                  : k}{" "}
              (one per line)
              <textarea
                rows="4"
                name={k}
                defaultValue={content[k]?.join("\n")}
              />
            </label>
          ))}
        </div>
        <div className="row my-5">
          <h2>Public profiles</h2>
          <button type="button" onClick={() => set([...profiles, {}])}>
            Add profile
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
                {l}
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
              Remove profile
            </button>
          </div>
        ))}
        {error && <p role="alert">{error}</p>}
        <button className="primary mt-5" disabled={busy}>
          Publish changes
        </button>
      </form>
    </>
  );
}
