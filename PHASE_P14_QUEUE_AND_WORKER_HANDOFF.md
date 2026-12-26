# Phase P14 — Queue & Worker Handoff

## Status
PARTIALLY_DURABLE (Postgres-backed outbox + dispatcher + worker runtime; no real worker background loop in production).

## Contracts
- Queue transport interface (provider-neutral).
- Worker bootstrap, heartbeat, lease, graceful shutdown.

## Metrics
- Outbox backlog, job queue depth, worker count, retry/DLQ counts.
