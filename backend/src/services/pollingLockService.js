const { randomUUID } = require("node:crypto");
const PollingLock = require("../models/PollingLock");

const LOCK_NAME = "security-event-polling";

async function acquirePollingLock({ leaseMs = Number(process.env.POLL_LOCK_LEASE_MS || 10 * 60_000), owner = randomUUID() } = {}) {
  const now = new Date();
  try {
    const lock = await PollingLock.findOneAndUpdate(
      { name: LOCK_NAME, leaseExpiresAt: { $lte: now } },
      { $set: { owner, leaseExpiresAt: new Date(now.getTime() + leaseMs) } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    return lock?.owner === owner ? { owner, leaseMs } : null;
  } catch (error) {
    // A duplicate-key race means another worker acquired the unique lock first.
    if (error.code === 11000) return null;
    throw error;
  }
}

async function renewPollingLock(lock, { now = Date.now() } = {}) {
  if (!lock?.owner) return false;
  const result = await PollingLock.updateOne(
    { name: LOCK_NAME, owner: lock.owner },
    { $set: { leaseExpiresAt: new Date(now + lock.leaseMs) } }
  );
  return result.modifiedCount === 1;
}

async function releasePollingLock(lock) {
  if (!lock?.owner) return;
  await PollingLock.deleteOne({ name: LOCK_NAME, owner: lock.owner });
}

module.exports = { acquirePollingLock, renewPollingLock, releasePollingLock, LOCK_NAME };
