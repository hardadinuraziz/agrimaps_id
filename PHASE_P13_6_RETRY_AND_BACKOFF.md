# Phase P13.6 — Retry & Backoff

## Implemented
- Exponential backoff with jitter in BackgroundDispatcher.
- Max attempts enforcement → DLQ.

## Status
PARTIAL (backoff in dispatcher; not persisted as next_attempt_at).
