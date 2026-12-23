const mongoose = require("mongoose");

const remediationRequestSchema = new mongoose.Schema({
  alertId: { type: mongoose.Schema.Types.ObjectId, ref: "Alert", required: true, index: true },
  targetUserId: { type: String, required: true },
  action: { type: String, enum: ["TEMPORARY_LOCK", "SUSPEND_ACCOUNT"], required: true },
  status: { type: String, enum: ["PENDING_APPROVAL", "APPROVED", "REJECTED", "SIMULATED"], default: "PENDING_APPROVAL", index: true },
  requestedBy: { type: String, default: "api-user" },
  reviewedBy: String,
  reason: { type: String, required: true },
  reviewedAt: Date,
  executedAt: Date,
  executionMode: { type: String, enum: ["SIMULATION"], default: "SIMULATION" }
}, { timestamps: true });

module.exports = mongoose.model("RemediationRequest", remediationRequestSchema);
