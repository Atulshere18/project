function requireAdminToken(req, res, next) {
  const expected = process.env.ADMIN_API_TOKEN;
  if (!expected) {
    return res.status(503).json({ error: "Admin actions are not configured" });
  }
  const authorization = req.get("authorization") || "";
  const [scheme, supplied] = authorization.split(" ");
  if (scheme !== "Bearer" || !supplied) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const crypto = require("node:crypto");
  const actualBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(actualBuffer, expectedBuffer)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

module.exports = { requireAdminToken };
