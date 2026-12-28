import { listData, medicineName } from "./listData.js";
import { api } from "./api";
export const currency = import.meta.env.VITE_CURRENCY || "USD";
export const money = (n, code = currency) =>
  new Intl.NumberFormat("en", { style: "currency", currency: code }).format(
    n / 100,
  );
export const date = (v) =>
  new Date(v).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
export const today = () => new Date().toISOString().slice(0, 10);
export const ref = () => crypto.randomUUID();
export const label = (m) => [m.name, m.strength, m.form].join(" ");
export const net = (s) =>
  s.totalMinor - s.refunds.reduce((v, f) => v + f.amountMinor, 0);
export const href = (page) => "#staff/" + page;
export async function all(path, token) {
  const rows = [];
  for (let page = 1; page <= 10000; page++) {
    const data = await api(path + "?limit=100&page=" + page, null, token);
    const batch = listData(data, path);
    rows.push(...batch);
    if (Array.isArray(data) || batch.length < 100) return rows;
  }
  throw Error("Too many records. Narrow your data set.");
}
export async function load(page, admin, token) {
  const paths = {
    dashboard: [
      "sales?limit=5",
      "inventory/alerts",
      "medicines",
      ...(admin ? ["dashboard", "sales/revenue"] : []),
    ],
    medicines: ["medicines"],
    inventory: [
      "medicines",
      "inventory/batches",
      "inventory/movements",
      "inventory/alerts",
      "suppliers",
      "inventory/purchases",
    ],
    suppliers: ["suppliers", "inventory/purchases", "medicines"],
    staff: ["staff"],
    queue: ["care/queue"],
    operations: admin
      ? ["work/shifts", "work/orders", "suppliers", "medicines"]
      : ["work/shifts"],
    billing: ["medicines", "inventory/batches"],
    sales: ["sales"],
    reports: [
      "inventory/batches",
      "inventory/movements",
      "medicines",
      "work/orders",
      "sales/revenue",
      "sales/revenue?period=month",
      "dashboard",
      "sales",
    ],
    enquiries: ["enquiries"],
    settings: ["content"],
  };
  const direct = ["care/queue", "dashboard", "content", "inventory/alerts"];
  const entries = await Promise.all(
    paths[page].map(async (path) => [
      path,
      direct.includes(path) || path.includes("?") || path === "sales/revenue"
        ? await api(path, null, token)
        : await all(path, token),
    ]),
  );
  const data = Object.fromEntries(entries);
  if (page === "queue")
    data["care/queue"] = listData(data["care/queue"], "care/queue");
  data.meds = new Map(data.medicines?.map((m) => [m._id, m]));
  data.drug = (id) => medicineName(data.meds, id);
  return data;
}
