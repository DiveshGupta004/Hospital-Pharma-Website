import { ZodError } from "zod";

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof ZodError) {
    if (process.env.NODE_ENV !== "production" && req.route?.path) {
      res.set("X-Pharmacy-Route", req.baseUrl + req.route.path);
    }
    return res.status(400).json({
      error: "Invalid input.",
      issues: error.issues.map((issue) => ({
        field: issue.path.join(".") || "request",
        message: issue.message,
      })),
    });
  }
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON." });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ error: "Request body too large." });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: "This record already exists." });
  }
  if (
    error.name === "MongoServerSelectionError" ||
    error.name === "MongoNetworkError"
  ) {
    return res.status(503).json({ error: "Database unavailable." });
  }
  if (error.code === 20)
    return res
      .status(503)
      .json({ error: "Billing requires MongoDB Atlas or a replica set." });
  if (error.publicStatus)
    return res.status(error.publicStatus).json({ error: error.message });
  console.error("Request failed", error.name, error.code);
  res.status(500).json({ error: "Internal server error." });
}
