const { executeReadOnlyQuery } = require("../integrations/snowflakeClient");

async function postQuery(req, res, next) {
  try {
    const { sql, limit } = req.body || {};
    const result = await executeReadOnlyQuery(sql, { limit });
    res.json({ data: result });
  } catch (error) {
    if (error.code === "SNOWFLAKE_NOT_CONFIGURED") {
      return res.status(503).json({ error: error.message, code: error.code });
    }
    if (/SQL query is required|Only one SQL statement|Only SELECT|prohibited SQL/.test(error.message)) {
      return res.status(400).json({ error: error.message, code: "INVALID_QUERY" });
    }
    next(error);
  }
}

module.exports = { postQuery };
