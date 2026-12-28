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
export function stats(sales, days, code, now = Date.now()) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const inside = (d) => Date.parse(d) >= +start && Date.parse(d) <= now;
  const periods = new Map(),
    units = new Map();
  let gross = 0,
    refunds = 0,
    count = 0;
  function add(d, n) {
    const key = new Date(d).toISOString().slice(0, days > 90 ? 7 : 10);
    periods.set(key, (periods.get(key) || 0) + n);
  }
  for (const s of sales) {
    if (s.currency !== code) continue;
    if (inside(s.createdAt)) {
      gross += s.totalMinor;
      count++;
      add(s.createdAt, s.totalMinor);
      for (const i of s.items)
        units.set(i.name, (units.get(i.name) || 0) + i.quantity);
    }
    for (const r of s.refunds || [])
      if (inside(r.at)) {
        refunds += r.amountMinor;
        add(r.at, -r.amountMinor);
      }
  }
  return {
    count,
    gross,
    refunds,
    net: gross - refunds,
    series: [...periods].sort(([a], [b]) => a.localeCompare(b)),
    top: [...units].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}
export function orders(meds, batches, target) {
  if (!Number.isSafeInteger(target) || target < 0) throw Error("Check target");
  const map = new Map();
  for (const b of batches)
    if (b.status === "available") {
      const n = b.quantity ?? b.units ?? b.remaining;
      if (!Number.isSafeInteger(n) || n < 0)
        throw Error("Check batch quantity field");
      map.set(b.medicine, n + (map.get(b.medicine) || 0));
    }
  return meds
    .map((m) => [m._id, target - (map.get(m._id) || 0)])
    .filter((x) => x[1] > 0);
}
export function parse(raw) {
  const rows = raw
    .trim()
    .split(/\r?\n/)
    .filter((s) => s.trim());
  if (rows.length > 100) throw Error("Limit 100 rows");
  const seen = new Set();
  return rows.map((s, i) => {
    const cols = s.split("\t").map((x) => x.trim());
    const [name, strength, form, manufacturer, category, price, imageUrl] =
      cols;
    const key = cols.slice(0, 4).join("|").toLowerCase();
    if (
      cols.length < 6 ||
      cols.length > 7 ||
      cols.slice(0, 6).some((x) => !x) ||
      !/^\d+(\.\d{1,2})?$/.test(price) ||
      Number(price) > 1000000 ||
      seen.has(key) ||
      (imageUrl && !/^https:\/\/\S+$/i.test(imageUrl))
    )
      throw Error("Invalid or duplicate row " + (i + 1));
    seen.add(key);
    return {
      name,
      strength,
      form,
      manufacturer,
      category,
      priceMinor: Math.round(Number(price) * 100),
      ...(imageUrl ? { imageUrl } : {}),
    };
  });
}
