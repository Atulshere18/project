const { scanSensitiveData } = require("./sensitiveDataScanner");

function detectSensitiveData(events) {
  const detections = [];
  for (const event of events) {
    const searchable = JSON.stringify({
      eventType: event.eventType,
      metadata: event.metadata || {}
    });
    const findings = scanSensitiveData(searchable);
    if (!findings.length) continue;
    const highestSeverity = findings.some(item => item.severity === "HIGH") ? "HIGH" : "MEDIUM";
    detections.push({
      type: "SENSITIVE_DATA_EXPOSURE",
      severity: highestSeverity,
      userId: event.userId,
      ipAddress: event.ipAddress,
      eventId: event.eventId,
      findings: findings.map(({ type, count, severity }) => ({ type, count, severity })),
      fingerprint: `SENSITIVE_DATA:${event.eventId}`
    });
  }
  return detections;
}

module.exports = { detectSensitiveData };
