import { ui } from "../services/labels";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
export default function SubmitForm({ action, label, children, success }) {
  const [status, setStatus] = useState("");
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("Sending…");
    try {
      await action(Object.fromEntries(new FormData(form)));
      form.reset();
      setStatus(success || "");
    } catch (err) {
      setStatus(err.message);
    }
  }
  return (
    <form className="panel" onSubmit={submit}>
      {children}
      <button disabled={status === "Sending…"} className="btn">
        {ui(label)}
        <ArrowRight size={17} />
      </button>
      <p role="status">{status}</p>
    </form>
  );
}
