const cron = require("node-cron");
const { createMockSecurityConnector } = require("../connectors/mockSecurityConnector");
const { createRestSecurityConnector } = require("../connectors/restSecurityConnector");
const { ingestEvents } = require("../services/eventService");
const { getPollingCursor, savePollingCursor } = require("../services/pollingStateService");
const { acquirePollingLock, renewPollingLock, releasePollingLock } = require("../services/pollingLockService");
const { retryWithBackoff } = require("../utils/retryWithBackoff");

async function runPollingOnce({ connector, ingest = ingestEvents, lockService = {
  acquire: acquirePollingLock,
  renew: renewPollingLock,
  release: releasePollingLock
}, stateService = { get: getPollingCursor, save: savePollingCursor } }) {
  const lock = await lockService.acquire();
  if (!lock) {
    console.info("Polling skipped: another worker holds the distributed lock");
    return { skipped: true, reason: "lock_held" };
  }

  const heartbeat = setInterval(async () => {
    try {
      const renewed = await lockService.renew(lock);
      if (!renewed) console.error("Polling lock lease could not be renewed");
    } catch (error) {
      console.error("Polling lock renewal failed", { message: error.message });
    }
  }, Math.max(1000, Math.floor(lock.leaseMs / 3)));
  heartbeat.unref?.();

  try {
    const isCursorConnector = typeof connector.fetchEvents === "function" && connector.supportsCursor === true;
    const cursor = isCursorConnector ? await stateService.get() : null;
    const fetched = await retryWithBackoff(() => connector.fetchEvents(cursor), {
      maxAttempts: Number(process.env.POLL_MAX_ATTEMPTS || 3),
      baseDelayMs: Number(process.env.POLL_RETRY_BASE_MS || 500),
      maxDelayMs: Number(process.env.POLL_RETRY_MAX_MS || 5000)
    });
    const events = Array.isArray(fetched) ? fetched : fetched.events;
    if (!Array.isArray(events)) throw new Error("Connector must return an events array");
    const result = await ingest(events);
    if (isCursorConnector && fetched.nextCursor !== undefined) {
      await stateService.save(fetched.nextCursor);
    }
    console.info("Polling completed", {
      ...result,
      pagesFetched: fetched.pagesFetched,
      hasMore: fetched.hasMore
    });
    return { ...result, pagesFetched: fetched.pagesFetched, hasMore: fetched.hasMore };
  } catch (error) {
    console.error("Polling failed after retries", { message: error.message });
    throw error;
  } finally {
    clearInterval(heartbeat);
    await lockService.release(lock);
  }
}

function startPollingJob() {
  const connector = process.env.SECURITY_API_URL && process.env.SECURITY_API_TOKEN
    ? createRestSecurityConnector()
    : createMockSecurityConnector();
  const expression = process.env.POLL_CRON || "*/5 * * * *";
  cron.schedule(expression, () => {
    runPollingOnce({ connector }).catch(() => {});
  });
  console.info(`Polling job scheduled: ${expression}`);
}

module.exports = { startPollingJob, runPollingOnce };
