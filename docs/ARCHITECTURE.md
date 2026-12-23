# Architecture

The application follows a layered backend design:

1. **Connector** obtains events from a provider. The initial connector is a deterministic mock adapter.
2. **Polling job** schedules collection and prevents overlapping executions within one Node.js process.
3. **Event service** persists normalized events. A unique eventId index makes repeated ingestion idempotent.
4. **Detection engine** evaluates independent rules and creates deduplicated alerts.
5. **Controllers/routes** expose the HTTP API; middleware centralizes errors and security headers.
6. **Dashboard/integrations** consume API results and notify operators.

## Current implementation boundary

This initial commit implements the backend foundation, mock event source, brute-force rule, basic sensitive-data scanner, event ingestion API and polling. Slack, Snowflake, remediation and the full dashboard are planned modules, not yet claimed as operational integrations. The polling lock is process-local; multi-instance deployments need a distributed lock or a single scheduler worker.
