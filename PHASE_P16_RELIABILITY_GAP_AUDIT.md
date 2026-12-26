# Phase P16 — Reliability Gap Audit

## Existing (verified)
- Immutable ledger (3 tests).
- PostgresJobStore (1 test).
- PostgresOutboxStore + DLQ (1 test).
- OutboxDispatcher (1 test).
- BackgroundDispatcher (retry/backoff) — no test.
- WorkerRuntime (1 test).
- BackgroundWorker (1 test).
- ModelAdapter (2 tests).

## Gaps
- No full outbox→worker→result lifecycle test.
- No lease management.
- No heartbeat persistence.
- No replay authorization.
- No real AI credentials.

## Classification
- Queue: PARTIALLY_DURABLE.
- Worker: PARTIALLY_IMPLEMENTED.
- AI: ADAPTER_READY (real blocked).
