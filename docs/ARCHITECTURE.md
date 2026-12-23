# Architecture

The application follows a layered backend design:

1. **Connector** obtains events from a provider. The current connector is a deterministic mock adapter.
2. **Polling job** schedules collection and prevents overlapping executions within one Node.js process.
3. **Event service** persists normalized events. A unique eventId index makes repeated ingestion idempotent.
4. **Detection engine** evaluates independent rules and creates deduplicated alerts.
5. **Routes/middleware/controllers** authenticate manual ingestion, validate requests, and delegate business logic.
6. **Dashboard** consumes the event-list API and displays recent activity.

## Ingestion security

The manual `POST /api/events/ingest` route requires an `Authorization: Bearer <token>` header. Configure the expected value using `INGEST_API_TOKEN`. If the token is not configured, the route fails closed with HTTP 503. The comparison uses Node's constant-time timing-safe comparison after checking equal byte lengths. The health and read-only event-list routes are not protected by this middleware in this demo.

## Current implementation boundary

The current branch includes the backend foundation, mock event source, brute-force rule, basic sensitive-data scanner, event ingestion API, polling and a simple dashboard. Slack alert notifications are implemented through the Bot API when configured, but Slack slash commands, Snowflake, provider-specific integrations and real remediation are not operational. The polling lock is process-local; multi-instance deployments need a distributed lock or a single scheduler worker. The current auth token is a simple shared secret, not a user identity or role-based access system.
