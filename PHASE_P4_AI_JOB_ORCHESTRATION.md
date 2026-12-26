# Phase P4 — AI Job Orchestration

## Existing
- JobQueue with priority, reserve_next, complete, fail.
- Job states: QUEUED, RESERVED, RUNNING, SUCCEEDED, FAILED, CANCELLED, EXPIRED.

## Gaps
- Persistence (DB) for jobs.
- Dead-letter handling.
- Lease/timeout.
- Worker registration.
