# Workspace Sentinel

Security monitoring, detection and automated response platform for workspace activity.

## MVP capabilities
- REST event ingestion with bearer-token configuration, pagination, timeouts and bounded retries
- Scheduled polling with overlap protection and event idempotency
- Rule-based brute-force and suspicious-login detection
- Sensitive-data scanning with redaction
- Alert management, audit history and simulated remediation
- Slack and Snowflake adapters with explicit mock modes
- React dashboard, Docker Compose and tests

## Quick start
1. Copy `backend/.env.example` to `backend/.env`.
2. Start MongoDB locally or use Docker Compose.
3. Run `cd backend && npm install && npm run seed && npm run dev`.
4. In another terminal run `cd frontend && npm install && npm run dev`.

Backend: http://localhost:5000  
Frontend: http://localhost:5173

## Docker
```bash
docker compose up --build
```

## Safety
This is an interview/demo project. Mock mode uses fictional events and simulated account actions. Real Slack, Snowflake or workspace integrations require credentials and provider-specific configuration. Do not commit secrets.
