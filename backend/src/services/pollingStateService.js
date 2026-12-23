const PollingState = require("../models/PollingState");

const STATE_NAME = "security-events";

async function getPollingCursor() {
  const state = await PollingState.findOne({ name: STATE_NAME }).lean();
  return state?.cursor || null;
}

async function savePollingCursor(cursor) {
  await PollingState.findOneAndUpdate(
    { name: STATE_NAME },
    { $set: { cursor: cursor || null, lastSuccessfulPollAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

module.exports = { getPollingCursor, savePollingCursor };
