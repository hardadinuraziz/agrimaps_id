# Phase P13.1 — Queue Durability Validation

## Verified
- Job state persists in Postgres across process restart (test passed).

## Not verified
- Outbox, dead-letter, retry backoff, worker heartbeat (not implemented).
