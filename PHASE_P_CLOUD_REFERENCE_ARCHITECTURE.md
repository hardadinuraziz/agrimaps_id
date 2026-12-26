# Phase P — Cloud Reference Architecture

## Network
- VPC with private subnets for DB/cache; public subnets for load balancer.
- Private service-to-service communication between NestJS and Python.

## Region Strategy
- Primary: Singapore (asia-southeast1) for full service/GPU availability; Jakarta for data residency if required.

## Application
- Cloud Run (or ECS Fargate): NestJS API, Next.js, Python ai-platform.
- Managed GPU: Vertex AI endpoints for model inference (T4/L4 initially).

## Database
- Cloud SQL PostgreSQL HA (Multi-AZ) with automated backups.

## Storage
- GCS/S3 for model artifacts, uploads, outputs (tenant-prefixed paths).

## Queue
- Pub/Sub/SQS for AI job orchestration.

## Cache
- Memorystore/ElastiCache (Redis) for entitlement cache, sessions.

## Monitoring
- Cloud Monitoring + OpenTelemetry traces + centralized logs.

## Backup & DR
- Automated DB backups, cross-region backup for DR, RPO/RTO documented.

## Security Boundaries
- Secrets in Secret Manager/Key Vault. No secrets in code. TLS everywhere. Tenant isolation at app layer.
