function detectBruteForce(events, { threshold = 5, windowMinutes = 5 } = {}) {
  const cutoff = Date.now() - windowMinutes * 60_000;
  const buckets = new Map();

  for (const event of events) {
    if (event.status !== "FAILED" || new Date(event.timestamp).getTime() < cutoff) continue;
    const key = [event.userId || "unknown", event.ipAddress || "unknown"].join(":");
    buckets.set(key, [...(buckets.get(key) || []), event]);
  }

  return [...buckets.entries()]
    .filter(([, matches]) => matches.length >= threshold)
    .map(([key, matches]) => ({
      type: "BRUTE_FORCE",
      severity: "HIGH",
      userId: matches[0].userId,
      ipAddress: matches[0].ipAddress,
      count: matches.length,
      windowMinutes,
      fingerprint: `BRUTE_FORCE:${key}:${Math.floor(Date.now() / (windowMinutes * 60_000))}`
    }));
}

module.exports = { detectBruteForce };
