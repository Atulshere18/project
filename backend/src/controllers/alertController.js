const alertService = require("../services/alertService");

async function getAlerts(req, res, next) {
  try {
    const alerts = await alertService.listAlerts({
      status: req.query.status,
      limit: req.query.limit
    });
    res.json({ alerts, count: alerts.length });
  } catch (error) {
    next(error);
  }
}

async function getAlertAudit(req, res, next) {
  try {
    const audit = await alertService.listAlertAudit(req.params.id, { limit: req.query.limit });
    res.json({ audit, count: audit.length });
  } catch (error) {
    next(error);
  }
}

async function patchAlertStatus(req, res, next) {
  try {
    const { status } = req.body || {};
    if (typeof status !== "string") {
      return res.status(400).json({ error: "status is required" });
    }
    const alert = await alertService.updateAlertStatus({
      alertId: req.params.id,
      status,
      actor: req.get("x-actor") || "api-user"
    });
    res.json({ alert });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAlerts, getAlertAudit, patchAlertStatus };
