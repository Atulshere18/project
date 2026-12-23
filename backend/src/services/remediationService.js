const mongoose = require("mongoose");
const Alert = require("../models/Alert");
const AuditLog = require("../models/AuditLog");
const RemediationRequest = require("../models/RemediationRequest");

const ACTIONS = ["TEMPORARY_LOCK", "SUSPEND_ACCOUNT"];

async function requestRemediation({ alertId, action, reason, actor = "api-user" }) {
  if (!mongoose.isValidObjectId(alertId)) {
    const error = new Error("Invalid alert ID");
    error.statusCode = 400;
    throw error;
  }
  if (!ACTIONS.includes(action)) {
    const error = new Error("Unsupported remediation action");
    error.statusCode = 400;
    throw error;
  }
  if (typeof reason !== "string" || reason.trim().length < 10 || reason.length > 500) {
    const error = new Error("A reason between 10 and 500 characters is required");
    error.statusCode = 400;
    throw error;
  }

  const alert = await Alert.findById(alertId);
  if (!alert) {
    const error = new Error("Alert not found");
    error.statusCode = 404;
    throw error;
  }
  if (!alert.userId) {
    const error = new Error("Alert has no target user");
    error.statusCode = 400;
    throw error;
  }

  const request = await RemediationRequest.create({
    alertId: alert._id,
    targetUserId: alert.userId,
    action,
    reason: reason.trim(),
    requestedBy: actor
  });
  await AuditLog.create({
    actor,
    action: "REMEDIATION_REQUESTED",
    target: String(request._id),
    details: { alertId: String(alert._id), targetUserId: alert.userId, remediation: action }
  });
  return request;
}

async function reviewRemediation({ requestId, decision, actor = "admin" }) {
  if (!mongoose.isValidObjectId(requestId)) {
    const error = new Error("Invalid remediation request ID");
    error.statusCode = 400;
    throw error;
  }
  if (!["APPROVE", "REJECT"].includes(decision)) {
    const error = new Error("Decision must be APPROVE or REJECT");
    error.statusCode = 400;
    throw error;
  }
  const request = await RemediationRequest.findById(requestId);
  if (!request) {
    const error = new Error("Remediation request not found");
    error.statusCode = 404;
    throw error;
  }
  if (request.status !== "PENDING_APPROVAL") {
    const error = new Error("Remediation request has already been reviewed");
    error.statusCode = 409;
    throw error;
  }

  request.status = decision === "APPROVE" ? "SIMULATED" : "REJECTED";
  request.reviewedBy = actor;
  request.reviewedAt = new Date();
  if (decision === "APPROVE") request.executedAt = new Date();
  await request.save();

  await AuditLog.create({
    actor,
    action: decision === "APPROVE" ? "REMEDIATION_SIMULATED" : "REMEDIATION_REJECTED",
    target: String(request._id),
    details: {
      alertId: String(request.alertId),
      targetUserId: request.targetUserId,
      remediation: request.action,
      executionMode: "SIMULATION"
    }
  });
  return request.toObject();
}

module.exports = { requestRemediation, reviewRemediation };
