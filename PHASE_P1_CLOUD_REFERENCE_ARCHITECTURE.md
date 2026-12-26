# Phase P1 — Cloud Reference Architecture

## Proposed
- Primary region: Singapore (asia-southeast1). DR: Jakarta (asia-southeast2) or vice versa.
- Edge: WAF + DDoS protection + load balancer.
- App: managed containers (Cloud Run/ECS) for NestJS + Next.js + ai-platform.
- DB: managed Postgres HA (Cloud SQL/RDS) Multi-AZ.
- Cache: Redis (Memorystore/ElastiCache).
- Queue: Pub/Sub/SQS for AI jobs.
- Storage: GCS/S3 (tenant-prefixed).
- GPU: Vertex AI/SageMaker managed endpoints.
- Observability: Cloud Monitoring + OpenTelemetry.
- Secrets: Secret Manager/Key Vault.
- IaC: Terraform (proposed).

## Environments
Separate dev/staging/prod with isolated DB and secrets.
