# Phase P — Cloud AI Architecture Audit

**Project:** AgriMap AI Enterprise  
**Phase:** P1 — Repository and Cloud Architecture Audit  
**Status:** Complete — read-only audit, no production changes  
**Date:** 2026-11-29  
**Classification:** Architecture audit document

---

## 1. Current Architecture

### 1.1 System Overview

AgriMap AI Enterprise is a full-stack agricultural SaaS platform with three application layers:

| Layer | Technology | Path | Port | Status |
|-------|-----------|------|------|--------|
| Control Plane (API) | NestJS + TypeScript | `apps/api/` | 3000 | Production-ready |
| Customer Web | Next.js + React | `apps/web/` | 3001 | Partial |
| Customer Mobile | React Native + Expo | `apps/mobile/` | 8081 | Partial |
| Python AI Service | FastAPI | `apps/ai/` | 8000 | Stub-only |
| Python AI Platform | FastAPI + Pydantic v2 | `apps/ai-platform/` | 8010 | Foundation scaffold |

All services connect to PostgreSQL 17 + PostGIS 3.7 (loopback-only, port 5432/5433). Redis 8.x (port 6379) is available for caching. Docker Compose orchestrates local development with named volumes for data persistence.

### 1.2 Control Plane (NestJS API)

**Implemented modules:**
- Auth (JWT, register/login/me, 15m expiry, bcrypt salt 10)
- Organizations & Memberships (OWNER/ADMIN/MEMBER/VIEWER, seats)
- Subscription & Billing (FREE/PRO/PREMIUM/ENTERPRISE plans, versioned pricing, invoices, payments Stripe/Midtrans/Xendit/Crypto)
- Finance (GL, journal entries, reconciliation, multi-currency, crypto ledger)
- Customer Management (360°, segmentation, intelligence, success ops, health scores)
- Agriculture (farms, fields, crop cycles, activities, harvests, inventory, traceability)
- GIS (polygon validation, haversine distance, satellite imagery model)
- BI/KPI Engine (refresh jobs, metric definitions, snapshots, data quality)
- Financial Performance Intelligence, Revenue Forecasting, Predictive Analytics, AI Decision Support (Phase O)

**Auth pattern:** `AuthenticatedRequest.user = { sub, email, role }` — uses `.sub`, NOT `.id`.

**ORM:** Prisma ORM 8 contract runtime (`@prisma/orm-postgres`), NOT `@prisma/client`. Contract at `database/prisma/contract.json`.

**Key AI models in Prisma schema:**
- `AIPrediction` (type, status PENDING/COMPLETED/ERROR, inputData/result Json, confidence Decimal(5,4), evaluationScore, modelVersionId)
- `ModelVersion` (name, version, type, isActive, metrics Json, trainedAt)

### 1.3 Python AI Platform (`apps/ai-platform/`)

Already scaffolded with modular architecture:

| Module | Path | Implemented |
|--------|------|-------------|
| Core | `core/` | config, logging, correlation IDs, error handling |
| Authentication | `authentication/` | HMAC-signed internal service identity, tenant context verification |
| Tenant Context | `tenant_context/` | TenantContext Pydantic model (org_id, user_id, subscription_id, plan_id, enabled_features, policy_version, request_id, authorization_context, issued_at/expires_at) |
| Entitlements | `entitlements/` | EntitlementPolicy engine (fail-closed, plan features, org overrides/denials) |
| Quotas | `quotas/` | QuotaManager (reserve/settle/release, in-memory limits) |
| Metering | `metering/` | UsageLedger (idempotent events), PostgresUsageStore, SqliteUsageStore |
| Gateway | `gateway/` | AIGateway (entitlement → quota → execute → settle → ledger) |
| Policies | `policies/` | Empty (placeholder) |
| Services | `services/` | GeospatialAIService (deterministic polygon measurement) |
| Models | `models/` | Empty |
| Registry | `registry/` | ModelRegistry (in-memory, ModelStatus lifecycle DRAFT→VALIDATING→APPROVED→DEPLOYED→DISABLED→RETIRED) |
| Evaluation | `evaluation/` | Empty |
| Workers | `workers/` | Job (7 states: QUEUED/RESERVED/RUNNING/SUCCEEDED/FAILED/CANCELLED/EXPIRED), JobQueue (in-memory heap) |
| Pipelines | `pipelines/` | Empty |
| Storage | `storage/` | tenant_path() helper |
| Observability | `observability/` | MetricsRegistry, OperatorRoles (7 roles) |
| Security | `security/` | Empty |
| Main app | `main.py` | FastAPI, /health, /ready, /v1/ping, correlation middleware, CORS, internal_ops + client_portal routers |

**Tests:** 14 test files, 24 tests passing (health, security, gateway, metering, registry, jobs, storage, postgres/sqlite store, geospatial, ops).

**Gaps:** In-memory only (no DB persistence for quotas, jobs, registry), no NestJS→Python signing integration, no real AI models, no ops center, no client portal endpoints beyond stubs.

### 1.4 Legacy Python AI Service (`apps/ai/`)

FastAPI monolith with 9 stub endpoints (categorize, reconcile-suggest, forecast, fraud-detect, yield-forecast, ndvi-anomaly, irrigation-recommendation, disease-risk, fertilizer-recommendation). All return `model: "stub"`, confidence 0.0. CORS `allow_origins=["*"]`. No authentication. No tenant isolation.

### 1.5 Infrastructure (Docker Compose)

```
postgres  → postgis/postgis:17-3.7, port 5432/5433, named volume postgres_data
pgadmin   → dpage/pgadmin4:9.11, port 5050
redis     → redis:8.4.8-alpine, port 6379, named volume redis_data
api       → NestJS, port 3000, depends on postgres+redis
web       → Next.js, port 3001, depends on api
ai        → FastAPI (apps/ai), port 8000
mobile    → React Native, port 8081
```

All ports bound to `127.0.0.1` (loopback only). No AI-platform service in docker-compose yet.

### 1.6 Environment & Secrets

`.env` and `.env.example` exist at project root. Docker compose uses `${VAR:?Set ...}` fail-fast pattern. No secret vault integration. AI platform `.env.example` at `apps/ai-platform/.env.example` includes `AI_PLATFORM_INTERNAL_SERVICE_SECRET=change-me-in-production`.

---

## 2. Reusable Components

| Component | Location | Reusability |
|-----------|----------|-------------|
| Prisma ORM 8 contract | `database/prisma/` | High — control plane data access, no `@prisma/client` |
| Auth/JWT module | `apps/api/src/auth/` | High — JWT validation for control plane → Python context signing |
| OrganizationAccessService | `apps/api/src/organizations/` | High — tenant membership verification |
| Subscription/Billing | `apps/api/src/billing/` | High — plan catalog, entitlements, invoices, payments |
| FeatureCatalog + Entitlement | `apps/api/src/pricing/` | High — plan features, add-ons, dependencies |
| AIPrediction + ModelVersion models | `database/prisma/schema.prisma` | High — prediction tracking, model versioning |
| Geospatial service (deterministic) | `apps/ai-platform/src/services/geospatial.py` | High — polygon validation, area, perimeter |
| TenantContext model | `apps/ai-platform/src/tenant_context/models.py` | High — tenant context propagation |
| EntitlementPolicy engine | `apps/ai-platform/src/entitlements/engine.py` | High — configurable, fail-closed |
| QuotaManager | `apps/ai-platform/src/quotas/manager.py` | High — reserve/settle/release pattern |
| UsageLedger + Postgres store | `apps/ai-platform/src/metering/` | High — idempotent usage events, PostgreSQL persistence |
| ModelRegistry | `apps/ai-platform/src/registry/models.py` | High — model status lifecycle |
| Job + JobQueue | `apps/ai-platform/src/workers/` | High — 7 job states, priority queue |
| HMAC service identity | `apps/ai-platform/src/authentication/service_identity.py` | High — signed internal context verification |
| MetricsRegistry + OperatorRoles | `apps/ai-platform/src/observability/` | Medium — in-memory metrics, 7 operator roles |
| Docker files | `apps/*/Dockerfile`, `docker-compose.yml` | Medium — container patterns exist |

---

## 3. Missing Components

| Component | Gap | Severity |
|-----------|-----|----------|
| NestJS → Python internal context signing | No client in NestJS that builds/sends HMAC-signed TenantContext to Python | CRITICAL |
| Python platform persistence | Quotas, jobs, model registry all in-memory only | CRITICAL |
| AI Gateway HTTP endpoints | Gateway logic exists but no FastAPI routes exposing it | HIGH |
| Model artifact storage | No object storage integration (S3/GCS/Azure Blob) | HIGH |
| Background workers | JobQueue is in-memory, no actual worker processes | HIGH |
| Internal AI Operations Center | `internal_ops.py` has 2 stub routes only | HIGH |
| Client AI Portal | `client_portal.py` has 2 stub routes only | HIGH |
| Real AI/ML models | All `apps/ai/` endpoints are stubs | HIGH |
| Model evaluation pipeline | `evaluation/` directory empty | HIGH |
| Observability (tracing) | MetricsRegistry only, no OpenTelemetry/Prometheus | HIGH |
| Distributed tracing | No correlation ID propagation across service boundary | MEDIUM |
| Rate limiting | No throttling on any Python endpoint | MEDIUM |
| Secrets management | `.env` only, no vault/KMS | MEDIUM |
| Health/liveness/readiness for Python platform | /health and /ready exist but shallow | MEDIUM |
| Mobile AI integration | No AI screens or API consumption in React Native | HIGH |
| Web AI integration | No AI pages in Next.js | HIGH |
| PostgreSQL RLS | No row-level security policies | MEDIUM |
| API versioning on Python platform | /v1 router exists but no versioning strategy documented | LOW |

---

## 4. Dependency Graph

```
Customer (Web/Mobile)
        │
        ▼
┌─────────────────┐
│   NestJS API    │◄────┐
│ (Control Plane) │     │
│  Auth/Org/Sub   │     │
│  Billing/Finance│     │
│  AIPrediction   │     │
│  ModelVersion   │     │
└─────────────────┘     │
        │               │
        │ HMAC-signed   │
        │ TenantContext │
        ▼               │
┌─────────────────┐     │
│ Python AI       │─────┘
│ Platform (P2)   │
│  Gateway        │
│  Entitlements   │
│  Quotas         │
│  Metering       │
│  Registry       │
│  Workers        │
│  Services       │
└─────────────────┘
        │
        ▼
   PostgreSQL
   (usage events, jobs, registry)
        │
        ▼
   Redis (cache, optional queue)
        │
        ▼
   Object Storage (model artifacts, results)
```

### 4.1 Control Plane → Data Plane Boundary

NestJS owns: auth, org, subscription, billing, customer data, AI prediction records, model version records.

Python AI Platform owns: inference execution, entitlement checks (via signed context), quota enforcement, usage metering, job orchestration, model registry (in-memory → persistent), domain AI services.

**Trust boundary:** NestJS signs TenantContext with HMAC using `AI_PLATFORM_INTERNAL_SERVICE_SECRET`. Python verifies signature before accepting any tenant data. Client-supplied org IDs are never trusted.

---

## 5. Security Risks

| Risk | Severity | Domain | Recommendation |
|------|----------|--------|----------------|
| No NestJS→Python signing client | CRITICAL | P3 Security | Implement NestJS service that builds/signs TenantContext and forwards to Python |
| Python platform in-memory only | CRITICAL | P5 Metering | Persist quotas, jobs, registry to PostgreSQL |
| Legacy `apps/ai` CORS `*` | MEDIUM | P3 Security | Restrict to known origins; route all traffic through ai-platform |
| Legacy `apps/ai` no auth | CRITICAL | P3 Security | Decommission or proxy through ai-platform with auth |
| No secrets vault | MEDIUM | P8 Compute | Integrate AWS KMS / HashiCorp Vault / GCP Secret Manager |
| No PostgreSQL RLS | MEDIUM | P3 Security | Add row-level policies as defense-in-depth |
| No rate limiting | MEDIUM | P6 Gateway | Add throttling per organization + feature |
| No audit logging | MEDIUM | P10 Ops Center | Audit all privileged AI operations |
| No model approval enforcement | HIGH | P7 Registry | Enforce APPROVED before DEPLOYED transition |
| No input validation on legacy endpoints | HIGH | P9 Domain | Validate all inputs with Pydantic v2 |

---

## 6. Infrastructure Bottlenecks

| Bottleneck | Impact | Mitigation |
|------------|--------|------------|
| Single PostgreSQL instance | AI usage metering writes compete with control plane queries | Separate read replica for AI platform reads; connection pooling |
| In-memory job queue | Job loss on restart; no horizontal scaling | Replace with Redis-backed queue or database-backed job table |
| No object storage | Model artifacts and large results have no durable store | Integrate S3-compatible storage with tenant-path isolation |
| No GPU | ML inference limited to CPU | Keep CPU-first; add GPU node pools only when justified by workload/cost |
| Loopback-only networking | Cannot deploy multi-host | Update docker-compose / cloud networking for inter-service communication |
| No observability pipeline | Cannot debug production issues | Add OpenTelemetry, structured logging, metrics export |

---

## 7. Cloud Deployment Options

### 7.1 AWS

| Service | Fit | Notes |
|---------|-----|-------|
| ECS/Fargate | Good | Managed containers, no K8s, integrates with ALB, Secrets Manager |
| RDS PostgreSQL | Good | Managed Postgres, optional PostGIS via RDS for PostgreSQL |
| ElastiCache Redis | Good | Managed Redis |
| S3 | Good | Object storage for model artifacts |
| Lambda | Optional | Event-driven inference (cold start concern) |
| SageMaker | Optional | Managed ML, GPU endpoints, higher cost |
| Secrets Manager | Good | Secret rotation, KMS integration |

**Regional considerations:** ap-southeast-1 (Singapore) for Indonesian customer data residency; us-east-1 for global.

### 7.2 Google Cloud

| Service | Fit | Notes |
|---------|-----|-------|
| Cloud Run | Good | Serverless containers, automatic scaling, no K8s |
| Cloud SQL PostgreSQL | Good | Managed Postgres |
| Memorystore Redis | Good | Managed Redis |
| Cloud Storage | Good | Object storage |
| Secret Manager | Good | Secret rotation |
| Vertex AI | Optional | Managed ML platform |

**Regional considerations:** asia-southeast1 (Singapore) for data residency.

### 7.3 Azure

| Service | Fit | Notes |
|---------|-----|-------|
| Container Apps | Good | Serverless containers, no K8s |
| Azure Database for PostgreSQL | Good | Managed Postgres |
| Azure Cache for Redis | Good | Managed Redis |
| Azure Blob Storage | Good | Object storage |
| Key Vault | Good | Secret management |
| Azure Machine Learning | Optional | Managed ML |

**Regional considerations:** Southeast Asia (Singapore) for data residency.

### 7.4 Recommendation

**AWS with ECS/Fargate + RDS PostgreSQL + ElastiCache + S3 + Secrets Manager** is recommended because:
- ECS/Fargate provides managed containers without Kubernetes complexity (aligns with "do not introduce Kubernetes by default")
- RDS PostgreSQL with read replicas separates AI metering writes from control plane
- Secrets Manager supports automated rotation
- S3 provides durable object storage for model artifacts
- Existing team likely has AWS familiarity (not verified — document assumption)
- ap-southeast-1 (Singapore) supports Indonesian data residency requirements

**Alternative:** Google Cloud Run + Cloud SQL if serverless scaling is preferred over container orchestration control.

---

## 8. Estimated Operational Cost Categories

| Category | Services | Cost Driver |
|----------|----------|-------------|
| Compute | ECS/Fargate tasks (CPU-only initially) | vCPU-hours, memory |
| Database | RDS PostgreSQL (primary + read replica) | Instance-hours, storage, I/O |
| Cache | ElastiCache Redis | Node-hours |
| Storage | S3 (model artifacts, results) | GB stored, requests |
| Secrets | Secrets Manager | API calls, secrets stored |
| Data Transfer | Inter-region, internet egress | GB transferred |
| Monitoring | CloudWatch | Logs, metrics, dashboards |
| AI/ML (future) | SageMaker endpoints (GPU) | Instance-hours, model storage |

**Guardrail:** CPU-only initial deployment. GPU infrastructure optional until workload and cost justify it.

---

## 9. Migration Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| NestJS→Python integration complexity | Medium | High | Build signing client incrementally; feature flag |
| Data consistency between control plane and Python platform | Medium | High | Use idempotency keys, eventual consistency, reconciliation jobs |
| Legacy `apps/ai` decommissioning | Low | Medium | Route through ai-platform gateway; deprecate legacy endpoints |
| Team skills gap (Python + MLOps) | Medium | Medium | Documentation, pair programming, gradual rollout |
| Cloud provider lock-in | Low | Medium | Abstract infrastructure interfaces; use managed services with export paths |
| Cost overrun from AI inference | Medium | High | Quota enforcement, fail-closed, cost alerts, FinOps dashboard |

---

## 10. Implementation Plan (Stages P2–P13)

| Stage | Focus | Key Deliverables | Depends On |
|-------|-------|-----------------|------------|
| P2 | Python AI Core | FastAPI app, config, logging, correlation, health/ready, DI, OpenAPI | P1 (audit complete) |
| P3 | Multi-Tenant Security | HMAC signing client in NestJS, verify in Python, fail-closed, replay protection | P2 |
| P4 | Subscription Entitlement | Entitlement engine integrated with NestJS plan catalog, org overrides | P3 |
| P5 | Usage Metering | PostgreSQL persistence for quotas/jobs/registry, idempotent ledger, reconciliation | P4 |
| P6 | AI Gateway | HTTP routes for sync/async/batch inference, job states, retries, timeouts | P5 |
| P7 | Model Registry | Persistent model registry, artifact storage, approval/deploy/rollback | P6 |
| P8 | Cloud Compute | Docker containers, ECS/Fargate or Cloud Run, health checks, resource limits | P7 |
| P9 | Domain Services | Geospatial, satellite, agriculture, enterprise AI services with entitlement declarations | P6 |
| P10 | Ops Center | AI service health, model management, job monitoring, tenant config, cost analytics | P9 |
| P11 | Customer Integration | Next.js + React Native AI screens, all through NestJS gateway | P10 |
| P12 | Observability | OpenTelemetry, tracing, metrics, alerts, SLIs/SLOs, backup validation | P11 |
| P13 | Testing | Unit/integration/contract/tenant isolation/quota/concurrency/idempotency/security tests | P12 |

---

## 11. Constraints (from project AGENTS.md + Phase P requirements)

- Preserve Prisma ORM 8 contract runtime; do NOT introduce `@prisma/client`
- Preserve existing modules and database records; do not reset the database
- Use `request.user.sub`, NOT `request.user.id`
- Preserve tenant isolation
- Do not provision paid cloud infrastructure without explicit approval
- Do not create duplicate services when reusable implementations exist
- Fail-closed authorization
- CPU-only initial deployment; GPU optional
- Configurable plans (FREE/PRO/PREMIUM/ENTERPRISE), not hardcoded
- Never trust client-supplied organization ID
- Never expose internal service credentials to web/mobile
- Distinguish actual provider expenses, estimated infrastructure costs, customer billable usage, internal platform usage
- Separate control plane from AI execution workloads

---

## 12. Conclusion

The Phase P foundation is partially built. `apps/ai-platform/` already contains a solid modular scaffold (core, authentication, tenant context, entitlements, quotas, metering, gateway, registry, workers, storage, observability) with 24 passing tests. The NestJS control plane is production-ready with full subscription/billing/entitlement infrastructure.

**Critical gaps to address in P2–P5:**
1. NestJS → Python HMAC signing client (trust boundary)
2. PostgreSQL persistence for Python platform (quotas, jobs, registry)
3. AI Gateway HTTP routes
4. Real AI model integration (replace stubs in `apps/ai/`)

**Recommended path:** Start with P2 (Python AI Core) to harden the existing scaffold, then P3 (security integration), P4 (entitlement), P5 (metering persistence). Do not modify production infrastructure during audit.
