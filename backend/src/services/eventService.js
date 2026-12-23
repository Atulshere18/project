const SecurityEvent = require("../models/SecurityEvent");
const Alert = require("../models/Alert");
const { detectBruteForce } = require("../detectors/bruteForceDetector");

async function ingestEvents(events) {
  const inserted = [];
  for (const event of events) {
    try {
      const doc = await SecurityEvent.create(event);
      inserted.push(doc);
    } catch (error) {
      if (error.code !== 11000) throw error; // unique eventId makes ingestion idempotent
    }
  }

  const recent = await SecurityEvent.find({
    timestamp: { $gte: new Date(Date.now() - 5 * 60_000) }
  }).lean();

  const detections = detectBruteForce(recent);
  for (const detection of detections) {
    await Alert.updateOne(
      { fingerprint: detection.fingerprint },
      { $setOnInsert: {
        fingerprint: detection.fingerprint,
        title: "Possible brute-force login",
        description: `${detection.count} failed attempts within ${detection.windowMinutes} minutes`,
        category: detection.type,
        severity: detection.severity,
        userId: detection.userId,
        ipAddress: detection.ipAddress,
        evidence: { count: detection.count, windowMinutes: detection.windowMinutes }
      } },
      { upsert: true }
    );
  }
  return { received: events.length, inserted: inserted.length, detections: detections.length };
}

async function listEvents({ limit = 50 } = {}) {
  return SecurityEvent.find().sort({ timestamp: -1 }).limit(Math.min(Number(limit) || 50, 200)).lean();
}

module.exports = { ingestEvents, listEvents };
