# Phase P13.3 — Outbox Dispatcher

## Implemented
- OutboxDispatcher.dispatch_once claims pending, publishes, marks delivered/failed.

## Status
PARTIAL (no retry backoff/jitter, no DLQ auto-move).
