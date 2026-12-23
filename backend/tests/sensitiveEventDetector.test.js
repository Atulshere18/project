const { detectSensitiveData } = require("../src/detectors/sensitiveEventDetector");

describe("detectSensitiveData", () => {
  test("creates redacted findings for sensitive values in event metadata", () => {
    const result = detectSensitiveData([{
      eventId: "evt-sensitive",
      eventType: "PROFILE_UPDATE",
      userId: "u1",
      metadata: { contact: "jane@example.com", password: "do-not-store-this" }
    }]);
    expect(result).toHaveLength(1);
    expect(result[0].severity).toBe("HIGH");
    expect(result[0].findings.map(item => item.type)).toEqual(expect.arrayContaining(["EMAIL", "PASSWORD_ASSIGNMENT"]));
    expect(JSON.stringify(result)).not.toContain("do-not-store-this");
  });

  test("returns no detection for clean events", () => {
    expect(detectSensitiveData([{ eventId: "evt-clean", eventType: "LOGIN", metadata: { device: "desktop" } }])).toHaveLength(0);
  });
});
