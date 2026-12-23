const { createRestSecurityConnector } = require("../src/connectors/restSecurityConnector");

describe("restSecurityConnector", () => {
  test("fetches multiple cursor pages", async () => {
    const fetchImpl = jest.fn()
      .mockResolvedValueOnce({
        ok: true, json: async () => ({ events: [{ eventId: "a" }], next_cursor: "cursor-2" })
      })
      .mockResolvedValueOnce({
        ok: true, json: async () => ({ events: [{ eventId: "b" }], next_cursor: null })
      });
    const connector = createRestSecurityConnector({
      endpoint: "https://security.example.test/events",
      token: "test-token",
      fetchImpl
    });
    const result = await connector.fetchEvents("cursor-1");
    expect(result.events.map(event => event.eventId)).toEqual(["a", "b"]);
    expect(result.hasMore).toBe(false);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[0][0].searchParams.get("cursor")).toBe("cursor-1");
    expect(fetchImpl.mock.calls[1][0].searchParams.get("cursor")).toBe("cursor-2");
    expect(fetchImpl.mock.calls[0][1].headers.Authorization).toBe("Bearer test-token");
  });

  test("rejects malformed provider payloads", async () => {
    const connector = createRestSecurityConnector({
      endpoint: "https://security.example.test/events",
      token: "test-token",
      fetchImpl: jest.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) })
    });
    await expect(connector.fetchEvents()).rejects.toThrow("events array");
  });

  test("surfaces HTTP status for retry policy", async () => {
    const connector = createRestSecurityConnector({
      endpoint: "https://security.example.test/events",
      token: "test-token",
      fetchImpl: jest.fn().mockResolvedValue({ ok: false, status: 429, headers: { get: () => "2" } })
    });
    await expect(connector.fetchEvents()).rejects.toMatchObject({ status: 429, retryAfter: "2" });
  });
});
