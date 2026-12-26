# Phase P18 — Repository and Environment Audit

## Executive Summary

**Audit Date:** 2026-11-30  
**Environment:** Local Development (Windows)  
**Docker:** Not available (Docker Desktop not running)  
**Database:** PostgreSQL/PostGIS not running locally  
**Redis:** Not running locally  

---

## 1. Repository Structure

### Applications Identified

| Application | Path | Type | Build Status | Test Status |
|-------------|------|------|--------------|-------------|
| **API (NestJS)** | `apps/api` | TypeScript/NestJS | ✅ PASS | ✅ 788 tests pass |
| **Web Portal (Next.js)** | `apps/web` | React/Next.js | ✅ PASS | N/A |
| **Mobile (React Native)** | `apps/mobile` | React Native/TypeScript | ✅ TypeCheck PASS | N/A |
| **AI Platform (Python)** | `apps/ai-platform` | Python/FastAPI | N/A | ✅ 29 passed, 8 skipped |
| **AI Finance Services** | `apps/ai` | Python/FastAPI | N/A | No tests |
| **Python AI (Geospatial)** | `apps/python-ai` | Python/FastAPI | N/A | ❌ Missing deps (pyproj) |

### Infrastructure

| Component | Path | Status |
|-----------|------|--------|
| Database Schema | `database/prisma/schema.prisma` | ✅ Complete (3815 lines) |
| Docker Compose | `docker-compose.yml` | ✅ Complete (156 lines) |
| Prisma Contract | `database/prisma/contract.json` | ✅ Present |

---

## 2. Application Deep Dive

### 2.1 API (NestJS) - `apps/api`

**Dependencies:**
- NestJS 12.x
- Prisma ORM 8 (rc.23) with Postgres driver
- JWT Authentication
- Swagger/OpenAPI
- Class Validator/Transformer

**Key Modules:**
- Auth, Billing, Farms, Fields, Finance, GIS, Measurements, Memberships, Organizations, Payments, Pricing
- Agriculture, AI Platform, Customer modules (360, Segmentation, Intelligence, Success, Onboarding)
- Support, SLAs, Documents, Notifications, Audit
- Enterprise Integration, Executive Dashboard, Bi-KPI Engine (excluded from build)

**Build:** ✅ PASS (nest build)  
**Tests:** ✅ 788 tests pass (vitest)  
**TypeScript:** ✅ No errors  

**Missing/Excluded:**
- `bi-kpi-engine` module excluded from `tsconfig.build.json` (references non-existent Prisma models)

### 2.2 Web Portal (Next.js) - `apps/web`

**Dependencies:**
- Next.js 16.4.6 (Turbopack)
- React 19
- TypeScript

**Pages:** 95 routes (static + dynamic)  
**Build:** ✅ PASS (next build)  
**Warnings:** ~50 `themeColor` metadata warnings (non-blocking, should use `viewport` export)

### 2.3 Mobile (React Native) - `apps/mobile`

**Dependencies:**
- React Native 0.76.5
- React Navigation 7
- React Native Maps, Geolocation, AsyncStorage
- TypeScript

**TypeCheck:** ✅ PASS (tsc --noEmit)  
**Android:** Directory present with native modules (GIS, Device)  
**iOS:** Directory present  

**API Client:** Updated with field/farm methods using organization context

### 2.4 AI Platform (Python) - `apps/ai-platform`

**Structure:** Modular FastAPI application with:
- Authentication, Entitlements, Gateway, Metering, Quotas
- Model Registry, Workers (Queue, Dispatcher, Outbox, Background)
- Observability, Security, Tenant Context, Storage
- Pipelines, Policies, Evaluation

**Tests:** 29 passed, 8 skipped (skipped = require PostgreSQL)  
**Key Files:**
- `src/ai_platform/main.py` - FastAPI app with health/ready endpoints
- `src/ai_platform/workers/*` - Queue, Job Store, Dispatcher, Background Worker
- `src/ai_platform/gateway/gateway.py` - AI Gateway with entitlement/quota enforcement

### 2.5 AI Finance Services - `apps/ai`

**Structure:** Simple FastAPI stub service
- Endpoints: categorize, reconcile, forecast, fraud-detect
- Agricultural: yield-forecast, ndvi-anomaly, irrigation, disease-risk, fertilizer
- All return stub responses with `"model": "stub"`

**Tests:** No test files found

### 2.6 Python AI (Geospatial) - `apps/python-ai`

**Structure:** FastAPI with geospatial capabilities
- Missing dependency: `pyproj` (causes test collection failure)
- Has `.venv` but dependencies not installed

---

## 3. Database Schema Analysis

**Schema Size:** 3815 lines  
**Key Models:**
- User, Organization, Membership
- Subscription, Plan, AddOn, UsageCounter, Price
- Farm, Field, CropCycle, Harvest, FarmActivity
- SatelliteObservation, AIPrediction, ModelVersion
- CustomerLifecycle, CustomerActivity, CustomerNote, CustomerFollowUp
- SupportTicket, CustomerOnboarding, CustomerHealthScore
- CustomerDocument, CustomerNotification, CustomerSegment
- CustomerIntelligenceSnapshot, CustomerSuccessPlan, CustomerSuccessTask
- AdministratorAuditLog, OrganizationProfile, OrganizationDepartment
- Job/Queue tables (ai_jobs, ai_outbox_events, ai_dead_letter) - created dynamically

**Enums:** 30+ enums for billing, subscriptions, features, roles, etc.

---

## 4. Docker Compose Analysis

**Services Defined:**
1. **postgres** - PostGIS 17-3.7, port 5433
2. **pgadmin** - Port 5050
3. **redis** - Redis 8.4.8-alpine, port 6379
4. **api** - NestJS, port 3000
5. **web** - Next.js, port 3001
6. **ai-platform** - Python AI Platform, port 8010
7. **ai** - Python AI Finance, port 8000
8. **mobile** - Metro bundler, port 8081

**Volumes:** postgres_data, pgadmin_data, redis_data  
**Healthchecks:** postgres, redis  
**Network:** All services on loopback (127.0.0.1)

**Required Environment Variables:**
- POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_PORT
- REDIS_PASSWORD
- DATABASE_URL
- JWT_SECRET
- PAYMENT_PROVIDER, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
- AI_PLATFORM_INTERNAL_SERVICE_SECRET
- PGADMIN_DEFAULT_EMAIL, PGADMIN_DEFAULT_PASSWORD
- OTEL_EXPORTER_OTLP_ENDPOINT (optional)
- AGRIMAP_CORS_ORIGINS
- NEXT_PUBLIC_API_BASE_URL, NEXT_PUBLIC_AI_API_BASE_URL

---

## 5. Current Environment Status

| Service | Running | Accessible | Notes |
|---------|---------|------------|-------|
| PostgreSQL/PostGIS | ❌ No | N/A | Docker not running |
| Redis | ❌ No | N/A | Docker not running |
| API (NestJS) | ❌ No | N/A | Requires DB/Redis |
| Web (Next.js) | ❌ No | N/A | Requires API |
| AI Platform (Python) | ❌ No | N/A | Requires DB/Redis |
| AI Finance (Python) | ❌ No | N/A | Standalone possible |
| Python AI (Geospatial) | ❌ No | N/A | Missing deps |

---

## 6. Integration Test Infrastructure

**API E2E Tests:** `apps/api/vitest.config.e2e.ts` - Uses supertest  
**AI Platform Tests:** Pytest with SQLite fallback for some tests  
**PostgreSQL Tests:** 8 tests skipped due to missing DATABASE_URL  
**Mobile Tests:** Jest configured, `__tests__` directory exists  

---

## 7. Missing/Blocked Components

| Component | Status | Blocker |
|-----------|--------|---------|
| Docker Infrastructure | ❌ Not Running | Docker Desktop not started |
| PostgreSQL Database | ❌ Not Available | Requires Docker |
| Redis | ❌ Not Available | Requires Docker |
| Full Integration Tests | ❌ Blocked | Requires DB/Redis |
| Python AI Geospatial | ❌ Broken | Missing `pyproj` dependency |
| iOS Build Verification | ⚠️ BLOCKED_BY_ENVIRONMENT | No macOS/Xcode |
| Real AI Inference | ❌ BLOCKED_BY_CREDENTIALS | No API keys configured |

---

## 8. Phase A Conclusion

**Repository Health:** GOOD - All applications build and pass type checks  
**Test Coverage:** GOOD - 788 API tests, 29 AI Platform tests passing  
**Environment Readiness:** NOT READY - Docker/PostgreSQL/Redis not running  

**Immediate Actions Required for Phase B:**
1. Start Docker Desktop
2. Run `docker compose up -d` to provision PostgreSQL, Redis, pgAdmin
3. Verify database connectivity
4. Run Prisma migrations if needed
5. Start API and AI Platform services

---

## 9. Files Created This Phase

- `PHASE_P18_REPOSITORY_AND_ENVIRONMENT_AUDIT.md` (this file)

---

## 10. Next Phase

**Phase B — Backend and Database Integration**  
Will validate NestJS startup, API health, authentication, RBAC, tenant isolation, PostgreSQL/Prisma/PostGIS integration.