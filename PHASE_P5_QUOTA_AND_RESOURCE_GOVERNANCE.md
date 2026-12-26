# Phase P5 — Quota & Resource Governance

## Existing
- QuotaManager (reserve/settle/release), UsageLedger (idempotent), PostgresUsageStore.

## Limits
- Jobs per period, concurrent jobs, GPU/CPU time, model requests, tokens, storage, input size, duration.

## Gaps
- Quota persistence for all dimensions.
- Budget threshold notifications.
