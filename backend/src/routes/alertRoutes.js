const router = require("express").Router();
const controller = require("../controllers/alertController");
const { requireIngestToken } = require("../middleware/requireIngestToken");

router.use(requireIngestToken);
router.get("/", controller.getAlerts);
router.patch("/:id/status", controller.patchAlertStatus);

module.exports = router;
