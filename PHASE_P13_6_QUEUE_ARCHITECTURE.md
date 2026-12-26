# Phase P13.6 — Queue Architecture

## Implemented
- PostgreSQL-backed queue (PostgresJobStore, PostgresOutboxStore, BackgroundDispatcher).
- Provider-neutral transport (interface-based).

## Scalability limits
- Postgres queue suitable for moderate throughput; move to dedicated broker (Redis/BullMQ) if >1000 jobs/sec or latency-sensitive.

## Status
PARTIALLY_DURABLE (background dispatcher + retry/backoff + DLQ routing implemented; worker integration partial).
