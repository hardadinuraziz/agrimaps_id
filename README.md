# AgriMap AI

AgriMap AI is a production-oriented MVP for agricultural land mapping, measurement, and intelligence. The repository is built in phases and now includes billing, pricing, payments, finance, and subscription management.

## Workspace

- `apps/api` — NestJS backend API (TypeScript, ESM, Node.js 22+)
- `apps/web` — Next.js dashboard (TypeScript, Node.js 22+)
- `apps/mobile` — React Native mobile app
- `apps/ai` — FastAPI finance/AI stub service (Python)
- `apps/python-ai` — Python geospatial service (FastAPI)
- `packages/*` — shared libraries (api-client, shared-types, validation)
- `database/prisma/schema.prisma` — Prisma ORM 8 contract schema (PostgreSQL + PostGIS)

## Prerequisites

- macOS, Linux, or Windows 11 with Docker Desktop (or OrbStack) running and Docker Compose v2 available
- Node.js 22.12 or newer
- Corepack and pnpm 10.12.1 (the repository pins pnpm in `package.json`)
- Python 3.12–3.14 (optional when running `apps/ai` / `apps/ai-platform` outside Docker)

## Configure local credentials

Copy `.env.example` to `.env` without replacing any existing `.env` file, then set unique, strong local passwords for PostgreSQL, pgAdmin, and Redis. `.env` is ignored by Git. Do not commit credentials.

```bash
# macOS / Linux
[ -f .env ] || cp .env.example .env
```

```powershell
# Windows PowerShell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

## Start and verify services

```bash
corepack pnpm install
docker compose config --quiet
npm run infra:up
docker compose ps
npm run infra:verify
```

Services bind to loopback only:
- PostgreSQL: `127.0.0.1:5433`
- pgAdmin: `http://127.0.0.1:5050`
- Redis: `127.0.0.1:6379`

Stop and remove containers while preserving data:

```powershell
docker compose down
```

Do **not** use `docker compose down -v` unless you intend to delete local database and service data.

## Start applications

```powershell
# API (NestJS) — http://127.0.0.1:3000, Swagger at /docs
corepack pnpm api:dev

# Web dashboard (Next.js) — http://127.0.0.1:3001
corepack pnpm --dir apps/web dev

# AI stub service (FastAPI) — http://127.0.0.1:8000
# See apps/ai/README.md or docs/ai/README.md
```

## Verification commands

| Command | Scope |
|---------|-------|
| `corepack pnpm api:build` | API production build |
| `corepack pnpm api:test` | API vitest suite |
| `corepack pnpm exec oxlint --type-aware src/ test/` | API lint |
| `corepack pnpm --dir apps/web build` | Web production build |
| `corepack pnpm --dir apps/web typecheck` | Web TypeScript check |
| `corepack pnpm --dir apps/web test` | Web vitest suite |
| `corepack pnpm --dir apps/mobile start` | Metro bundler |

## Implemented capability areas

- **Auth**: register, login, JWT (15-min expiry), role-based access (FARMER/ADMIN/ANALYST)
- **Organizations & Memberships**: create org, add/remove members, role management (OWNER/ADMIN/MEMBER/VIEWER)
- **Farms & Fields**: CRUD for farms and fields, organization-scoped
- **GIS**: polygon measurement (area/perimeter/centroid), Python geospatial service
- **Pricing (DB-backed)**: plans, versioned prices (monthly/annual, multi-currency), draft/published/archived, effective dates, custom org contracts, enterprise contracts
- **Add-ons**: recurring/one-time add-ons, marketplace catalog, quota bonuses
- **Subscriptions**: lifecycle (create, activate, renew, cancel, refund), plan changes with proration, grace period, tenant-isolated batch expiry
- **Payments**: checkout with immutable price snapshots, webhook signature verification, idempotency, amount/currency validation, mock + Stripe providers
- **Invoices**: create, status transitions, list, get with authorization
- **Finance — Customer**: income statement, receivables, payables, cashflow, trial balance (organization-scoped, functional currency)
- **Finance — Revenue Reconciliation**: reconcile bank transactions, list, summary, resolve
- **Finance — Agricultural**: farm/field/crop-cycle profitability, budget variance

## Data isolation rules

- Platform finance entities: ADMIN only
- Organization finance entities: explicit organization membership required (even for ADMIN)
- Subscriptions: user-scoped or organization-scoped; writes require membership
- Multi-currency: resolved from the finance entity's `functionalCurrency`, never hardcoded

## Security notes

- All host-published ports bind to `127.0.0.1` only
- `.env` is gitignored; never commit credentials
- `JWT_SECRET` must be a high-entropy value
- Stripe live mode requires `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
- Live corporate checkout remains disabled until webhook activation and billing reconciliation are verified
- No live payments, no bank transfers, no customer data exposed in this repository

## Documentation

- `docs/api/README.md` — API endpoint reference
- `docs/architecture/README.md` — architecture overview
- `docs/deployment/README.md` — deployment guide
- `docs/database/README.md` — database schema
- `docs/gis/README.md` — GIS documentation
- `docs/ai/README.md` — AI service documentation

## Current scope

GIS results are deterministic calculations, not cadastral/legal survey results. All AI endpoints are stubs (no trained models). Displayed field quotas are not enforced. Payment processing, tax, and commercial terms require separate verification before launch.
