import { ui } from "../services/labels";
import { useEffect, useState } from "react";
import { upload } from "../services/files";
export default function Avatar({ token = "cookie", staff = false }) {
  const path = staff ? "care/staff-avatar" : "care/avatar";
  const [src, set] = useState(""),
    [msg, note] = useState(""),
    [version, refresh] = useState(0);
  useEffect(() => {
    let active = true,
      url;
    fetch("/api/" + path, { headers: { Authorization: "Bearer " + token } })
      .then(async (r) => {
        if (r.status === 200) {
          const b = await r.blob();
          if (active) {
            url = URL.createObjectURL(b);
            set(url);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [token, path, version]);
  return (
    <div>
      {src && (
        <img
          width="64"
          height="64"
          style={{ borderRadius: "50%" }}
          src={src}
          alt="Profile"
        />
      )}
      <label>
        {ui("Profile photo")}{" "}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            try {
              await upload(path, e.target.files[0], token);
              refresh((v) => v + 1);
              note("Photo updated");
            } catch (err) {
              note(err.message);
            }
          }}
        />
      </label>
      <small role="status">{msg}</small>
    </div>
  );
}
