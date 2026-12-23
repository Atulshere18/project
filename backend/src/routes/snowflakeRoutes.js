const router = require("express").Router();
const { postQuery } = require("../controllers/snowflakeController");
const { requireIngestToken } = require("../middleware/requireIngestToken");

router.post("/query", requireIngestToken, postQuery);

module.exports = router;
