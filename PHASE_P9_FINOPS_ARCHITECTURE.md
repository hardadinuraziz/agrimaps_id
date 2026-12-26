# Phase P9 — FinOps Architecture

## Existing (verified)
- billing, billing-core modules; Midtrans/Xendit integrations.
- SubscriptionRepository, billing service in mobile.
- ai-platform metering (UsageLedger, QuotaManager, PostgresUsageStore).

## Proposed
- Immutable usage ledger (append-only).
- Cloud cost allocation (provider-neutral).
- Revenue intelligence metrics (MRR, ARR, ARPA, churn, NRR).
- Budget governance.

## Reuse
- Existing billing/payment infrastructure.
