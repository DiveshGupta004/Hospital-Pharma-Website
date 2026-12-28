import { ui } from "../services/labels";
import { useState, useEffect } from "react";
import { upload } from "../services/files";
function Preview({ file }) {
  const [src, set] = useState();
  useEffect(() => {
    const url = URL.createObjectURL(file);
    set(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img width="90" src={src} alt={file.name} />;
}
export default function PrescriptionUpload({ act, busy }) {
  const [files, set] = useState([]);
  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        const el = e.currentTarget;
        act(async () => {
          if (
            !files.length ||
            files.length > 5 ||
            files.some((f) => f.size > 4194304)
          )
            throw Error("Choose 1–5 images up to 4 MB each.");
          for (const file of files) {
            await upload("care/prescriptions", file, "cookie");
            set((prev) => prev.slice(1));
          }
          el.reset();
        });
      }}
    >
      <h3>{ui("Prescription review")}</h3>
      <p>
        {ui(
          "Use fictional examples only. Up to five images, 4 MB each. Each image creates a separate request.",
        )}{" "}
      </p>
      <label>
        {ui("Prescription images")}{" "}
        <input
          type="file"
          name="image"
          multiple
          disabled={busy}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => set([...e.target.files])}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {files.slice(0, 5).map((f, i) => (
          <Preview file={f} key={i} />
        ))}
      </div>
      <button disabled={busy} className="btn">
        {ui("Send for review")}{" "}
      </button>
    </form>
  );
}
