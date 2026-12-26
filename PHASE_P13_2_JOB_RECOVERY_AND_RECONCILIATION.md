# Phase P13.2 — Job Recovery & Reconciliation

## Implemented
- PostgresJobStore (durable state).
- Outbox claim_pending with lease.

## Gaps
- Stuck job detection, reconciliation job not implemented.
