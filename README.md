# Workspace Sentinel

A security-monitoring starter built to demonstrate event ingestion, scheduled polling, rule-based detection and an operator dashboard.

## Implemented in this branch
- Express API with health check and event listing.
- Bearer-token protection for the manual event-ingestion endpoint.
- MongoDB event, alert and audit-log models.
- Configurable REST security connector with cursor pagination (mock fallback), MongoDB distributed lease locking, persisted checkpoints and retry/backoff.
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







## Security analytics

The overview dashboard includes client-side charts derived from the currently loaded data:

- Seven-day event activity, split into successful and failed events. This is based on the latest 100 events returned by the events endpoint, so it is not a complete historical time series if more than 100 events exist.
- Alert severity distribution across the latest 200 loaded alerts.
- Top detection categories across the same loaded alert set.

These charts are operational summaries, not long-term reporting. For production analytics, aggregate events server-side by time bucket and paginate or query by date range rather than relying on a limited client-side sample.

## Alert audit timeline

The alert detail panel includes an investigation timeline backed by `GET /api/alerts/:id/audit`. It displays audit records associated with the selected alert, including status transitions and remediation review activity where those records target the alert ID. Status updates continue to be written to the audit log by the alert service.

Example:

```http
GET /api/alerts/ALERT_ID/audit?limit=100
Authorization: Bearer YOUR_INGEST_API_TOKEN
```

The endpoint is protected by the same demo shared-token middleware as alert management. Production deployments should use authenticated investigator identities and role-based access controls; the current `x-actor` header is a demo attribution field, not verified identity.

## Alert investigation dashboard

The React dashboard now loads the latest events and alerts, displays open/investigating/critical counts, supports status and text filters, and shows selected alert evidence. Investigators can move alerts to `INVESTIGATING`, `RESOLVED` or `FALSE_POSITIVE`; status changes are sent to the authenticated alert API and recorded in the audit log.

### Frontend setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Set `VITE_API_URL` to the backend API base URL. For local demo use only, set `VITE_SENTINEL_API_TOKEN` to the same value as backend `INGEST_API_TOKEN`, because the alert endpoints currently use that shared-token middleware. **Vite environment variables are public in the browser bundle. Never put a privileged or production secret in this variable.** A production deployment should replace this demo token with user authentication and server-side authorization (or a backend-for-frontend session) before exposing alert management.

## Detection rules

The ingestion pipeline currently evaluates three detection families:

- **Brute force:** five or more failed login events for the same user and IP within the configured five-minute window.
- **Impossible travel:** two successful login events for one user with valid `metadata.location.latitude` and `metadata.location.longitude` coordinates, at least 500 km apart and implying travel above 900 km/h within 24 hours. This is a risk signal, not proof of account compromise; VPNs, proxies, shared accounts and inaccurate geo-IP data can produce false positives.
- **Sensitive data:** scans newly ingested event metadata for email, Indian PAN, phone and password-assignment patterns. Alerts store finding types and counts only, never the matched values.

Example location metadata:

```json
{
  "location": { "latitude": 19.076, "longitude": 72.8777 },
  "device": "browser"
}
```

Impossible-travel detection requires the provider to supply trustworthy coordinates. The demo does not infer precise location from IP addresses. Detection thresholds are currently defaults in the detector and should be tuned against real provider data before production use.

## REST security connector and cursor pagination

Set `SECURITY_API_URL` and `SECURITY_API_TOKEN` in the backend environment to use the generic REST connector instead of the mock connector. The provider response contract is:

```json
{
  "events": [
    {
      "eventId": "provider-event-123",
      "eventType": "LOGIN",
      "userId": "user-123",
      "ipAddress": "203.0.113.20",
      "status": "FAILED",
      "timestamp": "2026-12-23T10:00:00.000Z",
      "metadata": {}
    }
  ],
  "next_cursor": "opaque-provider-cursor-or-null"
}
```

The connector sends the opaque cursor as a `cursor` query parameter, authenticates with a Bearer token, follows up to `SECURITY_API_MAX_PAGES` per run, and uses a request timeout. The last successfully ingested cursor is persisted in MongoDB; it is advanced only after ingestion succeeds. If a poll fails, the prior cursor remains, so the next run safely refetches the page. Unique provider event IDs prevent duplicate event records. When the REST settings are absent, the demo mock connector is used.

## Polling reliability

The polling worker uses a MongoDB-backed lease lock so multiple API instances do not intentionally process the same scheduled poll concurrently. The worker renews its lease while running and releases it in a `finally` block. If a process crashes, the lease expires and another worker can acquire it. Event IDs remain uniquely indexed so ingestion is idempotent even if a retry or crash causes a poll to be repeated.

Connector fetches use bounded exponential backoff with jitter. HTTP 408, 429, 5xx and network failures are retried up to `POLL_MAX_ATTEMPTS`; ordinary 4xx errors are not retried. A provider `Retry-After` value is respected when available.

Settings: `POLL_MAX_ATTEMPTS`, `POLL_RETRY_BASE_MS`, `POLL_RETRY_MAX_MS`, and `POLL_LOCK_LEASE_MS`. The lock lease defaults to ten minutes. MongoDB must be shared by all API instances for the lock to coordinate them.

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
