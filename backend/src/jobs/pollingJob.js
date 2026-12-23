const cron = require("node-cron");
const { createMockSecurityConnector } = require("../connectors/mockSecurityConnector");
const { ingestEvents } = require("../services/eventService");

let running = false;

function startPollingJob() {
  const connector = createMockSecurityConnector();
  const expression = process.env.POLL_CRON || "*/5 * * * *";

  cron.schedule(expression, async () => {
    if (running) {
      console.warn("Polling skipped: previous run is still active");
      return;
    }
    running = true;
    try {
      const events = await connector.fetchEvents();
      const result = await ingestEvents(events);
      console.info("Polling completed", result);
    } catch (error) {
      console.error("Polling failed", { message: error.message });
    } finally {
      running = false;
    }
  });

  console.info(`Polling job scheduled: ${expression}`);
}

module.exports = { startPollingJob };
