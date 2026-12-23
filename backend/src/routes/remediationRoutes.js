const router = require("express").Router();
const controller = require("../controllers/remediationController");
const { requireIngestToken } = require("../middleware/requireIngestToken");
const { requireAdminToken } = require("../middleware/requireAdminToken");

router.post("/alerts/:id/requests", requireIngestToken, controller.createRequest);
router.post("/requests/:requestId/review", requireAdminToken, controller.reviewRequest);

module.exports = router;
