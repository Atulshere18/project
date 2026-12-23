const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  actor: { type: String, default: "system" },
  action: { type: String, required: true },
  target: String,
  details: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

module.exports = mongoose.model("AuditLog", auditLogSchema);
