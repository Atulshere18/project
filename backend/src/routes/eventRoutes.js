const router = require("express").Router();
const controller = require("../controllers/eventController");
const { requireIngestToken } = require("../middleware/requireIngestToken");

router.get("/", controller.getEvents);
router.post("/ingest", requireIngestToken, controller.postEvents);

module.exports = router;
