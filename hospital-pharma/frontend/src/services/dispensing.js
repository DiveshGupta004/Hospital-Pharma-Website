export function allocate(batches, lines, cart = {}) {
  const next = { ...cart };
  for (const { medicine, quantity } of lines) {
    let need = quantity;
    if (!Number.isInteger(need) || need < 1)
      throw Error("Enter a positive whole quantity.");
    for (const b of batches
      .filter((b) => b.medicine === medicine && b.status === "available")
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))) {
      const taken = next[b._id] ?? 0;
      if (!Number.isInteger(taken) || taken < 0 || taken > b.quantity)
        throw Error("Check existing quantities.");
      const units = Math.min(need, b.quantity - taken);
      if (units) next[b._id] = taken + units;
      need -= units;
      if (!need) break;
    }
    if (need) throw Error("Insufficient available stock. Check inventory.");
  }
  if (Object.keys(next).length > 20)
    throw Error("Limit 20 batches per invoice.");
  return next;
}
export const outstanding = (s) =>
  s.totalMinor -
  s.refunds.reduce((n, r) => n + r.amountMinor, 0) -
  (s.payments || []).reduce((n, p) => n + p.amountMinor, 0);
