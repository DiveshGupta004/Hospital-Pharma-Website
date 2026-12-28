export function allowed(staff, page, restricted = false) {
  if (staff.role === "admin") return true;
  const permission = {
    queue: "canReview",
    billing: "canBill",
    inventory: "canStock",
    medicines: "canStock",
  }[page];
  return !restricted && (!permission || staff[permission] !== false);
}
