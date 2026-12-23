const crypto = require("node:crypto");

function verifySlackRequest(req, res, next) {
  const secret = process.env.SLACK_SIGNING_SECRET;
  if (!secret) return res.status(503).send("Slack integration is not configured");

  const timestamp = req.get("x-slack-request-timestamp") || "";
  const signature = req.get("x-slack-signature") || "";
  if (!/^\d+$/.test(timestamp) || !/^v0=[a-f0-9]{64}$/.test(signature)) {
    return res.status(401).send("Invalid Slack signature");
  }

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (ageSeconds > 300) return res.status(401).send("Expired Slack request");

  const rawBody = req.rawBody;
  if (!Buffer.isBuffer(rawBody)) return res.status(400).send("Missing raw request body");

  const base = Buffer.from(`v0:${timestamp}:${rawBody.toString("utf8")}`);
  const expected = `v0=${crypto.createHmac("sha256", secret).update(base).digest("hex")}`;
  const suppliedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (suppliedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    return res.status(401).send("Invalid Slack signature");
  }
  next();
}

module.exports = { verifySlackRequest };
