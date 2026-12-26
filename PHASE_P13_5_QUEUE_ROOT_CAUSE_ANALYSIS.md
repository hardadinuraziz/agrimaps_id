# Phase P13.5 — Queue Root Cause Analysis

## Why PARTIALLY_DURABLE
1. Outbox dispatcher is a manual method (dispatch_once), not a background process.
2. No worker integration (job claim/execute/acknowledge) connected to outbox.
3. No retry backoff/jitter implementation.
4. No lease expiry automation.
5. No dead-letter auto-routing on retry exhaustion.
6. No replay authorization.
7. No real queue transport (in-memory only).

## Gap Matrix
| Transition | Status |
|---|---|
| Business tx → outbox | PARTIAL (manual insert) |
| Outbox claim | IMPLEMENTED (claim_pending) |
| Publish | MANUAL (dispatch_once) |
| Consume | NOT IMPLEMENTED |
| Execute | NOT IMPLEMENTED |
| Persist result | PARTIAL (PostgresJobStore) |
| Acknowledge | PARTIAL (mark_delivered) |

## Recommendation
Full runtime integration requires background dispatcher + worker + transport. Not implemented due to scope.
