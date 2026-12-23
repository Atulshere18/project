require("dotenv").config();
const { connectDatabase } = require("../config/database");
const { ingestEvents } = require("../services/eventService");
const { createMockSecurityConnector } = require("../connectors/mockSecurityConnector");

(async () => {
  await connectDatabase();
  const connector = createMockSecurityConnector();
  const result = await ingestEvents(await connector.fetchEvents());
  console.log("Seed complete", result);
  process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
