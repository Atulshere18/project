const { listAlerts, updateAlertStatus } = require("../services/alertService");

async function handleSlackCommand(req, res) {
  const text = String(req.body.text || "").trim();
  const actor = req.body.user_name ? `slack:${req.body.user_name}` : "slack-user";
  const [action = "help", ...args] = text.split(/\s+/);

  try {
    if (action === "help") {
      return res.json({
        response_type: "ephemeral",
        text: "Commands: `list [OPEN|INVESTIGATING|RESOLVED|FALSE_POSITIVE]` or `status <alert-id> <OPEN|INVESTIGATING|RESOLVED|FALSE_POSITIVE>`."
      });
    }

    if (action === "list") {
      const status = args[0] ? args[0].toUpperCase() : undefined;
      const alerts = await listAlerts({ status, limit: 5 });
      if (!alerts.length) return res.json({ response_type: "ephemeral", text: "No matching alerts found." });
      const lines = alerts.map(alert =>
        `• *${alert.severity}* — ${alert.title} [${alert.status}]\n  ID: \`${alert._id}\``
      );
      return res.json({ response_type: "ephemeral", text: `Latest alerts:\n${lines.join("\n")}` });
    }

    if (action === "status") {
      const [alertId, rawStatus] = args;
      if (!alertId || !rawStatus || args.length !== 2) {
        return res.json({ response_type: "ephemeral", text: "Usage: status <alert-id> <OPEN|INVESTIGATING|RESOLVED|FALSE_POSITIVE>" });
      }
      const alert = await updateAlertStatus({ alertId, status: rawStatus.toUpperCase(), actor });
      return res.json({
        response_type: "ephemeral",
        text: `Alert \`${alert._id}\` updated to *${alert.status}*.`
      });
    }

    return res.json({ response_type: "ephemeral", text: "Unknown action. Use `/sentinel help`." });
  } catch (error) {
    const message = error.statusCode === 400 || error.statusCode === 404
      ? error.message
      : "Unable to process the command right now.";
    return res.json({ response_type: "ephemeral", text: message });
  }
}

module.exports = { handleSlackCommand };
