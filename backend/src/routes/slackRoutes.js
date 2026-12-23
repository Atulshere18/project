const router = require("express").Router();
const { verifySlackRequest } = require("../middleware/verifySlackRequest");
const { handleSlackCommand } = require("../controllers/slackCommandController");

router.post("/commands", verifySlackRequest, handleSlackCommand);

module.exports = router;
