# Phase P1 — AI Platform Architecture

## Existing (verified)
- apps/ai-platform: core, auth, tenant_context, entitlements, quotas, metering, gateway, registry, workers, storage, observability, ops, portal.

## Proposed enhancements
- AI Orchestrator for job routing.
- Managed GPU inference endpoints (external).
- Async job queue integration (Redis/PubSub).
- Model evaluation + monitoring.
- Per-tenant cost attribution via metering ledger.

## Job contract
jobId, tenantId, userId, modelId, modelVersion, status, input/output refs, retry, timeout, idempotency, usage, cost, audit.
