# Workspace Sentinel

A security-monitoring starter built to demonstrate event ingestion, scheduled polling, rule-based detection and an operator dashboard.

## Implemented in this branch
- Express API with health check and event listing.
- Bearer-token protection for the manual event-ingestion endpoint.
- MongoDB event, alert and audit-log models.
- Mock security-event connector and scheduled polling.
- Event de-duplication using provider event IDs.
- Authenticated alert listing and status transitions with audit-log entries.
- Brute-force detection for repeated failed logins from the same user and IP.
- Basic sensitive-data pattern scanner.
- React/Vite dashboard with event listing and manual refresh.
- Docker Compose configuration and Jest unit tests.

## Not yet implemented
Provider-specific production connectors, real account suspension/locking, and distributed scheduler locks are not implemented yet. An approval-gated remediation simulation is available. Slack slash commands support listing recent alerts and changing alert status. Alert management supports listing and status updates; it does not perform account remediation. Slack alert delivery is optional. Snowflake query execution is implemented when credentials are configured and is restricted to one SELECT statement. Do not treat the demo's mock connector or local detection as a production security control.

## Quick start
1. Copy `backend/.env.example` to `backend/.env`.
2. Set `INGEST_API_TOKEN` to a long random secret. The ingestion endpoint returns 503 when this setting is missing.
3. Start MongoDB locally, or use Docker Compose.
4. Run `cd backend && npm install && npm run seed && npm run dev`.
5. In another terminal run `cd frontend && npm install && npm run dev`.

Backend: http://localhost:5000  
Frontend: http://localhost:5173


Alert management uses the same bearer token as ingestion:

```bash
curl "http://localhost:5000/api/alerts?status=OPEN" \
  -H "Authorization: Bearer YOUR_INGEST_API_TOKEN"

curl -X PATCH http://localhost:5000/api/alerts/ALERT_ID/status \
  -H "Authorization: Bearer YOUR_INGEST_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"INVESTIGATING"}'
```

Allowed statuses: `OPEN`, `INVESTIGATING`, `RESOLVED`, `FALSE_POSITIVE`. Status changes are recorded in `AuditLog`.

Manual ingestion requires:
```bash
curl -X POST http://localhost:5000/api/events/ingest \
  -H "Authorization: Bearer YOUR_INGEST_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"events":[]}'
```



## Remediation approval workflow (simulation only)

A detection can create a remediation request, but it never directly locks or suspends an account. The request is pending until a separately authenticated admin reviews it.

Request a temporary lock simulation:
```bash
curl -X POST http://localhost:5000/api/remediation/alerts/ALERT_ID/requests \
  -H "Authorization: Bearer YOUR_INGEST_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"TEMPORARY_LOCK","reason":"Repeated failed logins from the same IP"}'
```

Approve or reject with the separate admin token:
```bash
curl -X POST http://localhost:5000/api/remediation/requests/REQUEST_ID/review \
  -H "Authorization: Bearer YOUR_ADMIN_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"decision":"APPROVE"}'
```

Supported actions: `TEMPORARY_LOCK`, `SUSPEND_ACCOUNT`. Supported decisions: `APPROVE`, `REJECT`. An approval ends in `SIMULATED` and writes an audit record; no provider API is called and no real account is changed. Set a distinct `ADMIN_API_TOKEN` in the backend environment before enabling reviews.

## Slack slash command

Create a Slack slash command (for example `/sentinel`) pointing to `https://YOUR_API_HOST/api/slack/commands`. Set the Slack app's **Signing Secret** as `SLACK_SIGNING_SECRET` in the backend environment, then restart the API. Slack request signatures and a five-minute timestamp window are verified before commands are processed.

Usage:
- `/sentinel help`
- `/sentinel list`
- `/sentinel list OPEN`
- `/sentinel status ALERT_ID INVESTIGATING`
- `/sentinel status ALERT_ID RESOLVED`

Responses are ephemeral (visible only to the command user). Status changes are written to the audit log. This command does not lock or suspend real accounts.

## Docker
```bash
docker compose up --build
```

## Tests
Run `cd backend && npm test`. Tests are included but have not been executed in this environment.

## Safety
This is an interview/demo project. Mock mode uses fictional events. No real account action is performed. Keep secrets out of Git and use provider-specific authorization, audit controls and approval workflows before connecting real systems.
