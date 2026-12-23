const mongoose = require("mongoose");

const securityEventSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true, index: true },
  provider: { type: String, default: "mock" },
  eventType: { type: String, required: true, index: true },
  userId: { type: String, index: true },
  ipAddress: { type: String, index: true },
  status: String,
  timestamp: { type: Date, required: true, index: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

module.exports = mongoose.model("SecurityEvent", securityEventSchema);
