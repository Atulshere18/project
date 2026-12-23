const SecurityEvent = require("../models/SecurityEvent");
const Alert = require("../models/Alert");
const { detectBruteForce } = require("../detectors/bruteForceDetector");
const { sendSlackAlert } = require("../integrations/slackNotifier");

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
  let alertsCreated = 0;
  for (const detection of detections) {
    const alert = {
      fingerprint: detection.fingerprint,
      title: "Possible brute-force login",
      description: `${detection.count} failed attempts within ${detection.windowMinutes} minutes`,
      category: detection.type,
      severity: detection.severity,
      userId: detection.userId,
      ipAddress: detection.ipAddress,
      evidence: { count: detection.count, windowMinutes: detection.windowMinutes }
    };

    const result = await Alert.updateOne(
      { fingerprint: detection.fingerprint },
      { $setOnInsert: alert },
      { upsert: true }
    );

    if (result.upsertedCount > 0) {
      alertsCreated += 1;
      try {
        await sendSlackAlert(alert);
      } catch (error) {
        // Notification failure must not roll back event ingestion or alert creation.
        console.warn("Slack notification failed", { message: error.message });
      }
    }
  }

  return {
    received: events.length,
    inserted: inserted.length,
    detections: detections.length,
    alertsCreated
  };
}

async function listEvents({ limit = 50 } = {}) {
  return SecurityEvent.find().sort({ timestamp: -1 }).limit(Math.min(Number(limit) || 50, 200)).lean();
}

module.exports = { ingestEvents, listEvents };
