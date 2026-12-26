# Phase P4 — AI Compute Architecture

## Existing (verified)
- apps/ai-platform: gateway, registry, workers (jobs/queue), metering, storage, observability.
- Provider-neutral execution targets defined in docs (LOCAL_CPU, MANAGED_GPU, etc.).

## Proposed
- Compute adapter interface (provider-neutral).
- Managed GPU deferred until provider approved.

## Reuse
- AIGateway, JobQueue, ModelRegistry, UsageLedger, QuotaManager.
