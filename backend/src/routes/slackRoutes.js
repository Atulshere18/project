const router = require("express").Router();
router.use(require("express").urlencoded({
  extended: false,
  verify: (req, res, buffer) => { req.rawBody = Buffer.from(buffer); }
}));
const { verifySlackRequest } = require("../middleware/verifySlackRequest");
const { handleSlackCommand } = require("../controllers/slackCommandController");

router.post("/commands", verifySlackRequest, handleSlackCommand);

module.exports = router;
