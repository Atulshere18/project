const { requireIngestToken } = require("../src/middleware/requireIngestToken");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

describe("requireIngestToken", () => {
  const originalToken = process.env.INGEST_API_TOKEN;
  afterEach(() => {
    if (originalToken === undefined) delete process.env.INGEST_API_TOKEN;
    else process.env.INGEST_API_TOKEN = originalToken;
  });

  test("rejects requests when the token is not configured", () => {
    delete process.env.INGEST_API_TOKEN;
    const res = response();
    const next = jest.fn();
    requireIngestToken({ get: () => "Bearer anything" }, res, next);
    expect(res.statusCode).toBe(503);
    expect(next).not.toHaveBeenCalled();
  });

  test("rejects missing or invalid bearer tokens", () => {
    process.env.INGEST_API_TOKEN = "correct-secret";
    const res = response();
    const next = jest.fn();
    requireIngestToken({ get: () => "" }, res, next);
    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("allows a matching bearer token", () => {
    process.env.INGEST_API_TOKEN = "correct-secret";
    const res = response();
    const next = jest.fn();
    requireIngestToken({ get: () => "Bearer correct-secret" }, res, next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
