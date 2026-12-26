# Phase P7 — AI Worker Resilience

## Existing
- JobQueue with retry, complete, fail.
- Idempotent usage store.

## Gaps
- Worker crash recovery not implemented.
- Dead-letter queue not implemented.
- Lease expiration not implemented.
- Duplicate billing prevention via idempotency (partial).
