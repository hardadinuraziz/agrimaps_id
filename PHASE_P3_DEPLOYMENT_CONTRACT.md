# Phase P3 — Deployment Contract

## Ports
- NestJS API: 3000
- Next.js web: 3001
- Python ai-platform: 8010
- Postgres: 5432

## Health
- /health, /ready

## Env vars
- DATABASE_URL, AI_PLATFORM_INTERNAL_SECRET, AI_PLATFORM_BASE_URL, etc.

## Resources (indicative)
- API: 1 vCPU, 2GB RAM.
- Web: 0.5 vCPU, 1GB RAM.
- ai-platform: 1 vCPU, 2GB RAM.

## Shutdown grace
- 30s graceful shutdown.
