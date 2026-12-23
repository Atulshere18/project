const router = require("express").Router();
const controller = require("../controllers/eventController");

router.get("/", controller.getEvents);
router.post("/ingest", controller.postEvents);

module.exports = router;
