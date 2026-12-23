# Manual interview challenges

Use these as live-change exercises. Make one change at a time and run tests.

1. Change the brute-force threshold from 5 to 7.
2. Change the detection window from 5 to 10 minutes.
3. Add a new sensitive-data pattern and a unit test.
4. Add a detector for unusual download volume.
5. Add cursor pagination to a real REST connector.
6. Handle HTTP 429 using Retry-After and jitter.
7. Add severity and status filters to the alerts API.
8. Add an alert status update endpoint.
9. Add an audit record when an alert is resolved.
10. Add a Slack notification adapter and mock test.
11. Add a slash command handler with signature verification.
12. Add a Snowflake query adapter using parameterized SQL.
13. Replace the process-local job lock with a Redis distributed lock.
14. Add account-lock remediation with admin approval.
15. Add integration tests for duplicate event ingestion.

## Current implementation status
The current branch contains a runnable starter foundation: Express API, MongoDB models, mock event connector, process-local cron lock, idempotent event ingestion, brute-force detector, sensitive-data scanner, a small React event dashboard, Docker Compose and initial detector tests.

Slack, Snowflake, authentication/authorization, full remediation, provider pagination, distributed locking and full alert UI remain follow-up implementation tasks. Do not describe these as complete in an interview until implemented and tested.
