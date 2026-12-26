# Phase P16 — Job State Machine

## States
PENDING, QUEUED, PROCESSING, RETRY_WAIT, COMPLETED, FAILED, DEAD_LETTER, CANCELLED, EXPIRED.

## Implemented
- JobState enum: QUEUED, RESERVED, RUNNING, SUCCEEDED, FAILED, CANCELLED, EXPIRED.

## Gaps
- RETRY_WAIT, DEAD_LETTER, PENDING not in enum.
- Transition validation not enforced.
