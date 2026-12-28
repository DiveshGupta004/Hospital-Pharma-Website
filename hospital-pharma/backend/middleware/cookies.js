export function cookie(req, key) {
  if (req.get("authorization") !== "Bearer cookie") return;
  return req.headers.cookie
    ?.split(/;\s*/)
    .find((x) => x.startsWith(key + "="))
    ?.slice(key.length + 1);
}
export function remember(res, key, token) {
  res.cookie(key, token, {
    maxAge: token ? 8 * 3600000 : 0,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/api",
  });
}
