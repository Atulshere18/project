function createMockSecurityConnector() {
  const now = Date.now();
  const events = Array.from({ length: 7 }, (_, index) => ({
    eventId: `demo-fail-${index + 1}`,
    provider: "mock",
    eventType: "LOGIN",
    userId: "user-demo",
    ipAddress: "203.0.113.10",
    status: "FAILED",
    timestamp: new Date(now - (6 - index) * 45_000),
    metadata: {}
  }));

  return {
    async fetchEvents() {
      return events;
    }
  };
}

module.exports = { createMockSecurityConnector };
