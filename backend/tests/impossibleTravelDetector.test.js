const { detectImpossibleTravel, distanceKm } = require("../src/detectors/impossibleTravelDetector");

describe("detectImpossibleTravel", () => {
  test("flags successful logins at distant locations in an implausibly short interval", () => {
    const base = Date.now();
    const events = [
      { eventId: "login-a", userId: "u1", status: "SUCCESS", timestamp: new Date(base), metadata: { location: { latitude: 19.076, longitude: 72.8777 } } },
      { eventId: "login-b", userId: "u1", status: "SUCCESS", timestamp: new Date(base + 30 * 60_000), ipAddress: "203.0.113.8", metadata: { location: { latitude: 28.6139, longitude: 77.209 } } }
    ];
    expect(detectImpossibleTravel(events)).toEqual([
      expect.objectContaining({ type: "IMPOSSIBLE_TRAVEL", userId: "u1", severity: "HIGH" })
    ]);
  });

  test("ignores failed logins and missing or invalid locations", () => {
    const events = [
      { eventId: "a", userId: "u1", status: "FAILED", timestamp: new Date(), metadata: { location: { latitude: 0, longitude: 0 } } },
      { eventId: "b", userId: "u1", status: "SUCCESS", timestamp: new Date(), metadata: { location: { latitude: 100, longitude: 200 } } }
    ];
    expect(detectImpossibleTravel(events)).toHaveLength(0);
  });

  test("calculates a positive distance", () => {
    expect(distanceKm({ latitude: 19, longitude: 72 }, { latitude: 28, longitude: 77 })).toBeGreaterThan(500);
  });
});
