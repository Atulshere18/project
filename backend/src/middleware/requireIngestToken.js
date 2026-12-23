function requireIngestToken(req, res, next) {
  const expectedToken = process.env.INGEST_API_TOKEN;

  if (!expectedToken) {
    return res.status(503).json({
      error: "Ingestion endpoint is not configured",
      code: "INGEST_AUTH_NOT_CONFIGURED"
    });
  }

  const authorization = req.get("authorization") || "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token || token.length !== expectedToken.length) {
    return res.status(401).json({ error: "Unauthorized", code: "INVALID_TOKEN" });
  }

  // Constant-time comparison avoids leaking token-prefix information.
  const crypto = require("node:crypto");
  const supplied = Buffer.from(token);
  const expected = Buffer.from(expectedToken);

  if (!crypto.timingSafeEqual(supplied, expected)) {
    return res.status(401).json({ error: "Unauthorized", code: "INVALID_TOKEN" });
  }

  next();
}

module.exports = { requireIngestToken };
