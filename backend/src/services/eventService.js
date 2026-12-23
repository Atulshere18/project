const SecurityEvent = require("../models/SecurityEvent");
const Alert = require("../models/Alert");
const { detectBruteForce } = require("../detectors/bruteForceDetector");
const { detectImpossibleTravel } = require("../detectors/impossibleTravelDetector");
const { detectSensitiveData } = require("../detectors/sensitiveEventDetector");
const { sendSlackAlert } = require("../integrations/slackNotifier");

const ALERT_TITLES = {
  BRUTE_FORCE: "Possible brute-force login",
  IMPOSSIBLE_TRAVEL: "Potential impossible-travel login",
  SENSITIVE_DATA_EXPOSURE: "Sensitive data detected in security event"
};

async function createDetectionAlerts(detections) {
  let alertsCreated = 0;
  for (const detection of detections) {
    const alert = {
      fingerprint: detection.fingerprint,
      title: ALERT_TITLES[detection.type] || "Security detection",
      description: detection.type === "BRUTE_FORCE"
        ? `${detection.count} failed attempts within ${detection.windowMinutes} minutes`
        : detection.type === "IMPOSSIBLE_TRAVEL"
          ? `Successful logins ${detection.distanceKm} km apart in ${detection.elapsedMinutes} minutes; estimated speed ${detection.estimatedSpeedKmh} km/h`
          : `Sensitive-data patterns detected: ${detection.findings.map(item => item.type).join(", ")}`,
      category: detection.type,
      severity: detection.severity,
      userId: detection.userId,
      ipAddress: detection.ipAddress,
      sourceEventIds: detection.eventId ? [detection.eventId] : undefined,
      evidence: detection.type === "BRUTE_FORCE"
        ? { count: detection.count, windowMinutes: detection.windowMinutes }
        : detection.type === "IMPOSSIBLE_TRAVEL"
          ? {
              distanceKm: detection.distanceKm,
              elapsedMinutes: detection.elapsedMinutes,
              estimatedSpeedKmh: detection.estimatedSpeedKmh
            }
          : { findings: detection.findings }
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
        console.warn("Slack notification failed", { message: error.message });
      }
    }
  }
  return alertsCreated;
}

async function ingestEvents(events) {
  if (!Array.isArray(events)) throw new TypeError("events must be an array");
  const inserted = [];
  for (const event of events) {
    try {
      const doc = await SecurityEvent.create(event);
      inserted.push(doc.toObject ? doc.toObject() : doc);
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }

  const recent = await SecurityEvent.find({
    timestamp: { $gte: new Date(Date.now() - 5 * 60_000) }
  }).lean();
  const travelWindow = await SecurityEvent.find({
    status: "SUCCESS",
    timestamp: { $gte: new Date(Date.now() - 24 * 60 * 60_000) }
  }).lean();

  const detections = [
    ...detectBruteForce(recent),
    ...detectImpossibleTravel(travelWindow),
    ...detectSensitiveData(inserted)
  ];
  const alertsCreated = await createDetectionAlerts(detections);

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

module.exports = { ingestEvents, listEvents, createDetectionAlerts };
