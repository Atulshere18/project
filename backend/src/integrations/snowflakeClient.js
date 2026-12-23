const snowflake = require("snowflake-sdk");

function validateReadOnlyQuery(sql) {
  if (typeof sql !== "string" || !sql.trim()) {
    throw new Error("SQL query is required");
  }

  const normalized = sql.trim();
  const withoutTrailingSemicolon = normalized.replace(/;\s*$/, "");
  if (withoutTrailingSemicolon.includes(";")) {
    throw new Error("Only one SQL statement is allowed");
  }
  if (!/^SELECT\b/i.test(withoutTrailingSemicolon)) {
    throw new Error("Only SELECT statements are allowed");
  }
  if (/\b(INSERT|UPDATE|DELETE|MERGE|DROP|ALTER|CREATE|TRUNCATE|CALL|COPY|PUT|REMOVE|GRANT|REVOKE)\b/i.test(withoutTrailingSemicolon)) {
    throw new Error("Query contains a prohibited SQL operation");
  }
  return withoutTrailingSemicolon;
}

function getSnowflakeConfig() {
  const required = ["SNOWFLAKE_ACCOUNT", "SNOWFLAKE_USERNAME", "SNOWFLAKE_PASSWORD"];
  const missing = required.filter(key => !process.env[key]);
  if (missing.length) {
    const error = new Error(\`Snowflake is not configured: \${missing.join(", ")}\`);
    error.code = "SNOWFLAKE_NOT_CONFIGURED";
    throw error;
  }

  return {
    account: process.env.SNOWFLAKE_ACCOUNT,
    username: process.env.SNOWFLAKE_USERNAME,
    password: process.env.SNOWFLAKE_PASSWORD,
    warehouse: process.env.SNOWFLAKE_WAREHOUSE,
    database: process.env.SNOWFLAKE_DATABASE,
    schema: process.env.SNOWFLAKE_SCHEMA,
    role: process.env.SNOWFLAKE_ROLE
  };
}

function executeReadOnlyQuery(sql, { limit = 100 } = {}) {
  const safeSql = validateReadOnlyQuery(sql);
  const rowLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const connection = snowflake.createConnection(getSnowflakeConfig());

  return new Promise((resolve, reject) => {
    connection.connect(connectError => {
      if (connectError) return reject(connectError);

      connection.execute({
        sqlText: `SELECT * FROM (${safeSql}) AS sentinel_result LIMIT ${rowLimit + 1}`,
        timeout: 15000,
        complete: (queryError, statement, rows) => {
          connection.destroy(destroyError => {
            if (queryError) return reject(queryError);
            if (destroyError) return reject(destroyError);
            const resultRows = Array.isArray(rows) ? rows : [];
            resolve({
              rows: resultRows.slice(0, rowLimit),
              rowCount: resultRows.length,
              truncated: resultRows.length > rowLimit,
              queryId: statement && statement.getQueryId ? statement.getQueryId() : null
            });
          });
        }
      });
    });
  });
}

module.exports = { validateReadOnlyQuery, executeReadOnlyQuery };
