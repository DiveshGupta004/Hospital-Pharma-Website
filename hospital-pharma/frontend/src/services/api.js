export async function api(path, body, token, method) {
  let response;
  try {
    response = await fetch("/api/" + path, {
      method: method || (body ? "POST" : "GET"),
      headers: {
        ...(body && { "Content-Type": "application/json" }),
        ...(token && { Authorization: "Bearer " + token }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw Error("Unable to connect to the pharmacy. Please try again.");
  }
  if (
    response.status === 401 &&
    !["care/me", "care/login", "care/profile", "care/logout"].includes(path) &&
    !path.startsWith("care/requests/") &&
    !path.startsWith("care/refill/") &&
    token &&
    path !== "auth/logout" &&
    path !== "auth/change-password"
  )
    window.dispatchEvent(new CustomEvent("session-expired", { detail: token }));
  if (response.status === 204) return;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const issue = result?.issues?.[0];
    const message =
      issue?.message ||
      result?.error ||
      "The pharmacy service is unavailable. Please try again.";
    if (import.meta.env.DEV && message === "Expected a MongoDB ID.") {
      const route = response.headers.get("X-Pharmacy-Route");
      const verb = method || (body ? "POST" : "GET");
      const endpoint = path.split("?")[0].replace(/[a-f0-9]{24}/gi, ":id");
      throw Error(
        message +
          " " +
          verb +
          " /api/" +
          endpoint +
          " (HTTP " +
          response.status +
          ")" +
          (route ? " · Route " + route : "") +
          (issue?.field ? " · Field " + issue.field : ""),
      );
    }
    throw Error(message);
  }
  return result;
}
