const router = require("express").Router();
const controller = require("../controllers/alertController");
const { requireIngestToken } = require("../middleware/requireIngestToken");

router.use(requireIngestToken);
router.get("/", controller.getAlerts);
router.get("/:id/audit", controller.getAlertAudit);
router.patch("/:id/status", controller.patchAlertStatus);

module.exports = router;
