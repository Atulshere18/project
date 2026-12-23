const { detectBruteForce } = require("../src/detectors/bruteForceDetector");

describe("detectBruteForce", () => {
  test("detects five failed events from the same user and IP in the window", () => {
    const events = Array.from({ length: 5 }, (_, i) => ({
      userId: "u1", ipAddress: "203.0.113.2", status: "FAILED",
      timestamp: new Date(Date.now() - i * 30_000)
    }));
    expect(detectBruteForce(events)).toHaveLength(1);
  });

  test("does not alert below threshold", () => {
    const events = Array.from({ length: 4 }, () => ({
      userId: "u1", ipAddress: "203.0.113.2", status: "FAILED", timestamp: new Date()
    }));
    expect(detectBruteForce(events)).toHaveLength(0);
  });
});
