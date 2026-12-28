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
    token &&
    path !== "auth/logout" &&
    path !== "auth/change-password"
  )
    window.dispatchEvent(new CustomEvent("session-expired", { detail: token }));
  if (response.status === 204) return;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw Error(
      result?.issues?.[0]?.message ||
        result?.error ||
        "The pharmacy service is unavailable. Please try again.",
    );
  return result;
}
