# Deployment Guide

## Local development

### 1. Install dependencies

```powershell
corepack pnpm install
```

### 2. Configure environment

Copy `.env.example` to `.env` without replacing an existing `.env`:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Set strong local values for `POSTGRES_PASSWORD`, `PGADMIN_DEFAULT_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`, and `DATABASE_URL`.

### 3. Start infrastructure

```powershell
docker compose config --quiet
docker compose up -d
docker compose ps
npm run infra:verify
```

Services bind to loopback:
- PostgreSQL: `127.0.0.1:5433`
- pgAdmin: `http://127.0.0.1:5050`
- Redis: `127.0.0.1:6379`

### 4. Start the API

```powershell
corepack pnpm api:dev
```

API: `http://127.0.0.1:3000` | Swagger: `http://127.0.0.1:3000/docs`

### 5. Start the web dashboard

```powershell
corepack pnpm --dir apps/web dev
```

Web: `http://127.0.0.1:3001`

## Production build

```powershell
corepack pnpm api:build
corepack pnpm --dir apps/web build
corepack pnpm api:test
corepack pnpm --dir apps/web test
corepack pnpm exec oxlint --type-aware src/ test/
```

## Docker

### API

```powershell
docker build -t agrimap-ai-api -f apps/api/Dockerfile apps/api
docker run -p 3000:3000 --env-file .env agrimap-ai-api
```

### Web

```powershell
docker build -t agrimap-ai-web -f apps/web/Dockerfile apps/web
docker run -p 3001:3001 --env-file .env agrimap-ai-web
```

### AI (Python)

```powershell
docker build -t agrimap-ai-ai -f apps/ai/Dockerfile apps/ai
docker run -p 8000:8000 --env-file .env agrimap-ai-ai
```

### Full stack with Compose

```powershell
docker compose up -d
```

This starts PostgreSQL, pgAdmin, Redis, API, Web, and AI services together.

## Stopping

```powershell
docker compose down
```

Do **not** use `docker compose down -v` unless you intend to delete local database and service data (named volumes are preserved by default).

## Security notes

- All host-published ports bind to `127.0.0.1` only
- `.env` is gitignored; never commit credentials
- `JWT_SECRET` must be a high-entropy value
- Stripe live mode requires `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
- Live corporate checkout remains disabled until webhook activation and billing reconciliation are verified
