# Phase O — Implementation Plan (Stage 1 Audit)

## Existing Modules Reusable
- bi-kpi-engine (KPI definitions, snapshots)
- finance (accounting, ledger)
- billing/billing-core (subscriptions, invoices)
- customers (lifecycle, health score)
- analytics (predictive-analytics module exists)

## Data Sources
- Organization, Membership, Subscription, Invoice, Payment, BillingAccount
- CustomerLifecycle, CustomerActivity, CustomerHealthScore
- Finance transactions, accounts
- Inventory (if present)

## Proposed Phase O Scope (minimal, additive)
1. Reuse bi-kpi-engine for KPI reporting.
2. Add revenue forecast service (moving average) in NestJS.
3. Add predictive analytics (churn risk heuristic) as ruleset.
4. Add executive command center endpoint aggregating KPIs.
5. Add frontend pages under /analytics.

## Constraints
- No DB reset; additive migrations only.
- Preserve existing 698+ tests.
- Money in integer minor units.

## Next
Stage 2: data warehouse design (Postgres analytical schema/views) — evaluate materialized views first.
