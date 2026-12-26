# Phase P8 — Cloud Compute & Scaling (Documentation)

## Container
- Dockerfile at apps/ai-platform/Dockerfile (python:3.12-slim, uvicorn port 8010).

## Recommended Initial Deployment
- Managed container (ECS Fargate / Cloud Run) for ai-platform.
- Managed Postgres (RDS/Cloud SQL) reusing existing DATABASE_URL.
- Object storage (S3/GCS) for model artifacts (future).
- No Kubernetes initially.

## Scaling
- Horizontal: scale containers by CPU/memory.
- Workers: separate deployment unit when queue introduced.

## Guardrails
- CPU-only initially; GPU optional.
- No paid infra provisioned without approval.

## Health
- /health and /ready endpoints.
