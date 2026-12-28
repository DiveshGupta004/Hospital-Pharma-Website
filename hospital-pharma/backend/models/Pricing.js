export function quote(price, qty, discount, gst, included) {
  if (
    ![price, qty, discount, gst].every(Number.isSafeInteger) ||
    price < 0 ||
    qty < 1 ||
    discount < 0 ||
    discount > 10000 ||
    gst < 0 ||
    gst > 10000
  )
    throw Error("Invalid amount or rate");
  const gross = BigInt(price) * BigInt(qty);
  const round = (n, d) => (n + d / 2n) / d;
  const saving = round(gross * BigInt(discount), 10000n);
  const amount = gross - saving;
  const tax = round(
    amount * BigInt(gst),
    10000n + (included ? BigInt(gst) : 0n),
  );
  const total = included ? amount : amount + tax;
  if (gross > Number.MAX_SAFE_INTEGER || total > Number.MAX_SAFE_INTEGER)
    throw Error("Amount too large");
  return [Number(saving), Number(total - tax), Number(tax), Number(total)];
}
export function balance(s) {
  return (
    s.totalMinor -
    s.refunds.reduce((n, r) => n + r.amountMinor, 0) -
    s.payments.reduce((n, p) => n + p.amountMinor, 0)
  );
}
export function portion(total, n, qty) {
  return Number(
    (BigInt(total) * BigInt(n) + BigInt(Math.floor(qty / 2))) / BigInt(qty),
  );
}
