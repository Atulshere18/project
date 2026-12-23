const Alert = require("../models/Alert");
const AuditLog = require("../models/AuditLog");

const STATUSES = ["OPEN", "INVESTIGATING", "RESOLVED", "FALSE_POSITIVE"];

async function listAlerts({ status, limit = 50 } = {}) {
  const filter = {};
  if (status) {
    if (!STATUSES.includes(status)) {
      const error = new Error("Invalid alert status");
      error.statusCode = 400;
      throw error;
    }
    filter.status = status;
  }
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  return Alert.find(filter).sort({ createdAt: -1 }).limit(safeLimit).lean();
}

async function listAlertAudit(alertId, { limit = 100 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 200);
  return AuditLog.find({ target: String(alertId) }).sort({ createdAt: -1 }).limit(safeLimit).lean();
}

async function updateAlertStatus({ alertId, status, actor = "api-user" }) {
  if (!STATUSES.includes(status)) {
    const error = new Error("Invalid alert status");
    error.statusCode = 400;
    throw error;
  }
  const alert = await Alert.findById(alertId);
  if (!alert) {
    const error = new Error("Alert not found");
    error.statusCode = 404;
    throw error;
  }
  const previousStatus = alert.status;
  alert.status = status;
  alert.resolvedAt = status === "RESOLVED" || status === "FALSE_POSITIVE" ? new Date() : undefined;
  await alert.save();
  await AuditLog.create({
    actor,
    action: "ALERT_STATUS_CHANGED",
    target: String(alert._id),
    details: { previousStatus, newStatus: status }
  });
  return alert.toObject();
}

module.exports = { listAlerts, listAlertAudit, updateAlertStatus, STATUSES };
