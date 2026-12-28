// Queue responses are plain arrays. Other portal collections use { items }.
export function listData(value, path) {
  const rows = Array.isArray(value) ? value : value?.items;
  if (
    !Array.isArray(rows) ||
    rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))
  ) {
    throw new Error(
      "Could not read /api/" +
        path +
        ". Check that the frontend and backend versions match.",
    );
  }
  return rows;
}
export function medicineName(meds, ref) {
  const id = typeof ref === "string" ? ref : ref?._id;
  const med = meds.get(id);
  if (med) return [med.name, med.strength, med.form].join(" ");
  return typeof id === "string" && id
    ? "Archived · " + id.slice(-6)
    : "Medicine unavailable";
}
