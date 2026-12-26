# Architecture Overview

AgriMap AI is a multi-repo monorepo (pnpm workspace) consisting of:

- `apps/api` — NestJS backend API (TypeScript, ESM, Node.js 22+)
- `apps/web` — Next.js dashboard (TypeScript, Node.js 22+)
- `apps/mobile` — React Native mobile app
- `apps/ai` — FastAPI stub service (Python)
- `apps/python-ai` — Python geospatial service (FastAPI)
- `packages/*` — shared libraries (api-client, shared-types, validation)
- `database/prisma/schema.prisma` — Prisma ORM 8 contract schema (PostgreSQL + PostGIS)

## Communication

- Web → API: REST over HTTP (`NEXT_PUBLIC_API_BASE_URL`)
- Web → Python AI: REST (`NEXT_PUBLIC_AI_API_BASE_URL`)
- API → PostgreSQL: Prisma ORM 8 contract client (`database/prisma/contract.json`)
- Mobile → API: REST

## Data isolation

- Platform finance entities: ADMIN only
- Organization finance entities: explicit organization membership required (even for ADMIN)
- Subscriptions: user-scoped or organization-scoped; writes require membership
- Multi-currency: resolved from the finance entity's `functionalCurrency`, never hardcoded

## Pricing

- DB-backed pricing catalog (`Plan`, `PlanPrice` models)
- Monthly/annual intervals, multi-currency (IDR, USD, configurable)
- Draft/published/archived price versioning with effective dates
- Custom org contract pricing and enterprise contracts
- Add-ons with recurring/one-time billing

## Payments

- Immutable price snapshots persisted on `Invoice` records at checkout
- Webhook signature verification + idempotency
- Amount/currency validation against the resolved price
- Mock provider for local development (`PAYMENT_PROVIDER=mock`)
- Stripe provider for live checkout

## Infrastructure (Docker Compose)

- PostgreSQL 17 + PostGIS 3.7 (loopback port 5433)
- pgAdmin (loopback port 5050)
- Redis (loopback port 6379)
- Named volumes for data persistence (`postgres_data`, `pgadmin_data`, `redis_data`)

All service ports bind to `127.0.0.1` only.

## Build & test commands

| Command | Scope |
|---------|-------|
| `corepack pnpm install` | Root workspace install |
| `corepack pnpm api:dev` | API dev server |
| `corepack pnpm api:build` | API production build |
| `corepack pnpm api:test` | API vitest suite |
| `corepack pnpm --dir apps/web dev` | Web dev server |
| `corepack pnpm --dir apps/web build` | Web production build |
| `corepack pnpm --dir apps/web typecheck` | Web TypeScript check |
| `corepack pnpm --dir apps/web test` | Web vitest suite |
| `corepack pnpm --dir apps/mobile start` | Metro bundler |
| `docker compose up -d` | Local infra (Postgres, pgAdmin, Redis) |
