# Python AI Platform — Architecture Audit

## 1. Existing Components

### 1.1 `apps/ai` — Finance AI stub service
- FastAPI monolith (`main.py`) with 10 endpoints, all returning stub responses ("model not trained yet").
- Endpoints: categorize, reconcile-suggest, forecast, fraud-detect, yield-forecast, ndvi-anomaly, irrigation-recommendation, disease-risk, fertilizer-recommendation.
- `services/`: empty `__init__.py` + 4 stub modules (categorization, forecasting, fraud_detection, reconciliation) each ~400 bytes.
- Dependencies: fastapi>=0.104, uvicorn>=0.24, pydantic>=2.5, httpx>=0.25, python-dotenv.
- Dockerfile: python:3.14-alpine, exposes 8000, CORS `*`.
- **Security risk**: CORS allows all origins with credentials.

### 1.2 `apps/python-ai` — Deterministic geospatial service
- Properly structured package: `src/agrimap_ai/` with `main.py`, `schemas.py`, `geospatial.py`.
- Uses pyproj, shapely for WGS84 geodesic area/perimeter, coordinate transforms.
- Pydantic v2 with `extra="forbid"`.
- CORS restricted to localhost:3001 origins.
- Tests: pytest with httpx.
- No AI/ML — deterministic geometry only.

### 1.3 NestJS API (`apps/api`)
- Subscription, billing, organization, membership, RBAC modules exist.
- Prisma ORM 8 contract runtime (no `@prisma/client`).
- AuthenticatedRequest.user has `sub`, `email`, `role`.
- Customer management, Phase M modules exist (support tickets, customer lifecycle, onboarding, health score, documents, notifications).

### 1.4 Web (`apps/web`)
- Next.js + React, download page exists.

### 1.5 Infrastructure
- Docker compose, monitoring dir, .github workflows.
- PostgreSQL on port 5432/5434 (DB availability inconsistent).

## 2. Reusable Infrastructure
- `apps/python-ai` package structure (src layout, pyproject.toml, pytest config, ruff).
- FastAPI + Pydantic v2 patterns.
- Deterministic geospatial algorithms (shapely/pyproj).
- NestJS subscription/billing/org/membership/RBAC modules for control plane.

## 3. Missing Components
- No multi-tenant context propagation (no signed internal request context).
- No subscription entitlement engine in Python.
- No usage metering / quota system.
- No AI gateway / model routing.
- No model registry / lifecycle.
- No background job orchestration.
- No internal AI ops center.
- No client AI portal integration.
- No observability/FinOps layer.
- No data governance / tenant-aware storage.
- No tests beyond geospatial API tests.

## 4. Dependency Risks
- `apps/ai` uses unpinned `>=` versions (security/reproducibility risk).
- `apps/ai` Dockerfile uses python:3.14-alpine (very new, may lack wheels).
- Two competing Python services with no shared package.
- No lockfile for `apps/ai`.

## 5. Security Risks
- `apps/ai` CORS `*` with credentials.
- No authentication on any Python endpoint.
- No tenant isolation.
- No input validation (payload: dict).
- No rate limiting.
- No audit logging.
- No secret management.

## 6. Proposed Architecture
Create `apps/ai-platform/` as a modular Python foundation reusing `apps/python-ai` patterns:
- `core/` — config, logging, errors, correlation IDs
- `gateway/` — AI execution gateway
- `authentication/` — internal service identity verification
- `tenant_context/` — tenant context model + validation
- `entitlements/` — configurable entitlement engine
- `quotas/` — quota reservation/settlement
- `metering/` — usage events + ledger
- `policies/` — access policies
- `services/` — domain AI services
- `models/` — model registry
- `registry/` — model registry
- `evaluation/` — model evaluation
- `workers/` — background job workers
- `pipelines/` — AI pipelines
- `storage/` — tenant-aware storage
- `observability/` — metrics, tracing
- `security/` — secrets, audit

NestJS remains control plane (auth, subscription, billing, RBAC). Python is data plane. Internal context signed by NestJS, verified by Python.

## 7. Implementation Stages
Stage 1 — Architecture audit (this document) ✅
Stage 2 — Python AI Core platform
Stage 3 — Multi-tenant security
Stage 4 — Subscription entitlement engine
Stage 5 — Usage metering & quota management
Stage 6 — AI gateway & model routing
Stage 7 — Model registry & lifecycle
Stage 8 — AI service domains
Stage 9 — Background job orchestration
Stage 10 — Internal AI Operations Center
Stage 11 — Client AI Portal
Stage 12 — Data governance & storage
Stage 13 — Observability & AI FinOps
Stage 14 — Security & regression testing
Stage 15 — Deployment readiness

## 8. Immediate Next Steps
1. Create `apps/ai-platform/` package skeleton with pyproject.toml, src layout, tests.
2. Implement core: config validation, structured logging, correlation IDs, error handling, health/readiness.
3. Implement authentication: internal service identity (HMAC-signed context from NestJS).
4. Implement tenant context model.
5. Do not modify existing `apps/ai` or `apps/python-ai` yet — migrate later.

## 9. Constraints
- Preserve Prisma ORM 8 contract architecture.
- Do not introduce `@prisma/client`.
- Do not reset/drop database.
- CPU-only initial deployment; GPU optional.
- Configurable plans, not hardcoded.
- Fail-closed authorization.
- Immutable usage events.
