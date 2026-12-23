require("dotenv").config();
const app = require("./app");
const { connectDatabase } = require("./config/database");
const { startPollingJob } = require("./jobs/pollingJob");

const port = Number(process.env.PORT || 5000);

async function start() {
  await connectDatabase();
  app.listen(port, () => console.log(`Workspace Sentinel API listening on ${port}`));
  if (process.env.DEMO_MODE !== "false") startPollingJob();
}

start().catch(error => {
  console.error("Startup failed", error);
  process.exit(1);
});
