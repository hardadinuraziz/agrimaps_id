# Phase P4 — AI Usage & Cost Attribution

## Existing
- UsageLedger (idempotent), QuotaManager, PostgresUsageStore (ai_usage_events).
- Every job records usage via gateway.

## Gaps
- GPU seconds, CPU, memory, token usage not yet measured.
- Cost estimate vs reconciled cost separation.
- Per-tenant cost attribution dashboard.
