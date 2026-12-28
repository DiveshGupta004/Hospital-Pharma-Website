import { ui } from "../../services/labels";
import { Receipt } from "../../pharmaPlus/Print";
import { useState } from "react";
import { usePortal } from "../../context/PortalContext";
import { Download } from "lucide-react";
export default function Invoice({ sale }) {
  const { token, notify } = usePortal(),
    [busy, set] = useState(false);
  async function download() {
    set(true);
    try {
      const response = await fetch("/api/sales/" + sale._id + "/invoice", {
        headers: { Authorization: "Bearer " + token },
      });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("pdf")
      )
        throw Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await response.blob());
      link.download =
        "invoice-" + (sale.invoiceNumber || sale.reference) + ".pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      notify("Could not download invoice. Please retry.");
    } finally {
      set(false);
    }
  }
  return (
    <>
      <Receipt sale={sale} />
      <button disabled={busy} onClick={download}>
        <Download />
        {ui("Invoice")}{" "}
      </button>
    </>
  );
}
