const crypto = require("node:crypto");
const { verifySlackRequest } = require("../src/middleware/verifySlackRequest");

describe("verifySlackRequest", () => {
  const oldSecret = process.env.SLACK_SIGNING_SECRET;
  afterEach(() => {
    if (oldSecret === undefined) delete process.env.SLACK_SIGNING_SECRET;
    else process.env.SLACK_SIGNING_SECRET = oldSecret;
  });

  function signedRequest(body, timestamp = String(Math.floor(Date.now() / 1000))) {
    const rawBody = Buffer.from(body);
    const signature = "v0=" + crypto.createHmac("sha256", "test-secret")
      .update(`v0:${timestamp}:${body}`).digest("hex");
    return {
      rawBody,
      get: name => ({
        "x-slack-request-timestamp": timestamp,
        "x-slack-signature": signature
      }[name.toLowerCase()])
    };
  }

  test("accepts a valid signature", () => {
    process.env.SLACK_SIGNING_SECRET = "test-secret";
    const req = signedRequest("command=%2Fsentinel&text=help");
    const res = { status: jest.fn().mockReturnThis(), send: jest.fn() };
    const next = jest.fn();
    verifySlackRequest(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  test("rejects stale requests", () => {
    process.env.SLACK_SIGNING_SECRET = "test-secret";
    const old = String(Math.floor(Date.now() / 1000) - 400);
    const req = signedRequest("text=help", old);
    const res = { status: jest.fn().mockReturnThis(), send: jest.fn() };
    verifySlackRequest(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("fails closed when signing secret is missing", () => {
    delete process.env.SLACK_SIGNING_SECRET;
    const res = { status: jest.fn().mockReturnThis(), send: jest.fn() };
    verifySlackRequest({ get: () => "", rawBody: Buffer.from("") }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(503);
  });
});
