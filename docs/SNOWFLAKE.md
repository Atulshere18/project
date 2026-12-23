# Snowflake integration

Workspace Sentinel exposes an authenticated read-only query endpoint for investigating security telemetry stored in Snowflake.

## Configuration

Set these values in `backend/.env`:

- `SNOWFLAKE_ACCOUNT`
- `SNOWFLAKE_USERNAME`
- `SNOWFLAKE_PASSWORD`
- Optional: `SNOWFLAKE_WAREHOUSE`, `SNOWFLAKE_DATABASE`, `SNOWFLAKE_SCHEMA`, `SNOWFLAKE_ROLE`

Use a dedicated Snowflake service user with the minimum required privileges. Grant read access only to the intended security-event views or tables. Never commit credentials.

## API

`POST /api/integrations/snowflake/query`

Headers:
```
Authorization: Bearer YOUR_INGEST_API_TOKEN
Content-Type: application/json
```

Body:
```json
{
  "sql": "SELECT CURRENT_USER(), CURRENT_ROLE()",
  "limit": 100
}
```

The endpoint accepts a single SELECT statement, rejects obvious write/DDL operations and caps returned rows to 500 (default 100). Query execution has a 15-second timeout. It returns rows, row count, truncation status and Snowflake query ID.

## Important security boundary

This is an interview/demo query interface, not a general-purpose SQL workbench. Regex validation is only a defensive guardrail, not a complete SQL parser or authorization boundary. Production deployments should use fixed parameterized query templates or allowlisted views, a least-privilege service role, strict network controls and audit logging. The bearer token is a shared secret, not per-user authorization.
