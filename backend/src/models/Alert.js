const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema({
  fingerprint: { type: String, unique: true, sparse: true, index: true },
  title: { type: String, required: true },
  description: String,
  category: { type: String, required: true },
  severity: { type: String, enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"], default: "MEDIUM" },
  status: { type: String, enum: ["OPEN", "INVESTIGATING", "RESOLVED", "FALSE_POSITIVE"], default: "OPEN" },
  userId: String,
  ipAddress: String,
  evidence: { type: mongoose.Schema.Types.Mixed, default: {} },
  sourceEventIds: [String],
  resolvedAt: Date
}, { timestamps: true });

module.exports = mongoose.model("Alert", alertSchema);
