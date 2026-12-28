let selection;
export function replaceSale(s, r) {
  selection = {
    exchange: { sale: s._id, refund: r.reference },
    patient: s.patient || "",
    original: s.invoiceNumber || s.reference,
  };
  location.hash = "staff/billing?exchange";
}
export function currentExchange() {
  return location.hash.endsWith("?exchange") ||
    location.hash.endsWith("?pickup")
    ? selection
    : null;
}
export function clearExchange() {
  selection = null;
  history.replaceState(null, "", "#staff/billing");
}
export function startRequest(r) {
  selection = { requestId: r._id, patient: r.patient._id, lines: r.lines };
  location.hash = "staff/billing?pickup";
}
export function forgetSelection() {
  selection = null;
}
