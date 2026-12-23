const mongoose = require("mongoose");

const pollingStateSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  cursor: { type: String, default: null },
  lastSuccessfulPollAt: Date
}, { timestamps: true });

module.exports = mongoose.model("PollingState", pollingStateSchema);
