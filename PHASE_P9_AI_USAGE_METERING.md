# Phase P9 — AI Usage Metering

## Existing
- UsageEvent, UsageLedger (idempotent), QuotaManager, PostgresUsageStore.

## Required fields
- usage ID, tenant, org, user, job, model, version, type, quantity, unit, timestamp, cost estimate, reconciliation status.

## Gaps
- GPU/CPU seconds, memory, tokens, network not yet measured.
