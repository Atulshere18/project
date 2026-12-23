const service = require("../services/remediationService");

async function createRequest(req, res, next) {
  try {
    const request = await service.requestRemediation({
      alertId: req.params.id,
      action: req.body.action,
      reason: req.body.reason,
      actor: req.get("x-actor") || "api-user"
    });
    res.status(201).json({ request, message: "Remediation queued for admin approval. No account action was performed." });
  } catch (error) {
    next(error);
  }
}

async function reviewRequest(req, res, next) {
  try {
    const request = await service.reviewRemediation({
      requestId: req.params.requestId,
      decision: req.body.decision,
      actor: req.get("x-actor") || "admin"
    });
    res.json({ request, message: request.status === "SIMULATED"
      ? "Approval recorded; simulation completed. No external account was changed."
      : "Remediation request rejected." });
  } catch (error) {
    next(error);
  }
}

module.exports = { createRequest, reviewRequest };
