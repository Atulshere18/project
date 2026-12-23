const mongoose = require("mongoose");

const pollingLockSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  owner: { type: String, required: true },
  leaseExpiresAt: { type: Date, required: true, index: true }
}, { timestamps: true });

module.exports = mongoose.model("PollingLock", pollingLockSchema);
