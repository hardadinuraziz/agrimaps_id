# Phase P13.4 — Queue Runtime Integration

## Implemented
- OutboxDispatcher (claim/publish/mark delivered/failed).
- retry_failed, move_to_dead_letter, replay_dead_letter methods.
- PostgresJobStore durable state.

## Tests
- test_outbox, test_dispatcher, test_retry_replay, test_postgres_job_store all pass.

## Status
PARTIALLY_DURABLE (outbox + DLQ + dispatcher; full worker integration partial).
