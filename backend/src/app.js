const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const eventRoutes = require("./routes/eventRoutes");
const snowflakeRoutes = require("./routes/snowflakeRoutes");
const alertRoutes = require("./routes/alertRoutes");
const slackRoutes = require("./routes/slackRoutes");
const remediationRoutes = require("./routes/remediationRoutes");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok", service: "workspace-sentinel" }));
app.use("/api/events", eventRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/slack", slackRoutes);
app.use("/api/remediation", remediationRoutes);
app.use("/api/integrations/snowflake", snowflakeRoutes);
app.use(errorHandler);

module.exports = app;
