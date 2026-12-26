# Phase P — Cloud Provider Evaluation

## Repository Audit Summary
- NestJS + Next.js + RN mobile + Python (apps/ai, apps/python-ai, apps/ai-platform).
- Postgres 127.0.0.1:5432, Prisma ORM 8. No Redis, no object storage, no queue, no cloud infra.

## Provider Comparison

### AWS
- Compute: ECS Fargate (managed containers), Lambda.
- GPU: SageMaker (managed endpoints), EC2 GPU (g4dn, g5, p4d, p5).
- DB: RDS PostgreSQL Multi-AZ.
- Storage: S3. Queue: SQS. Cache: ElastiCache. Monitoring: CloudWatch. Secrets: Secrets Manager/KMS.
- Regions: Jakarta (ap-southeast-3) limited services; Singapore (ap-southeast-1) full. GPU SKUs vary by region; verify quotas.

### Google Cloud
- Compute: Cloud Run (containers, GPU preview in some regions).
- GPU: Vertex AI (managed endpoints, GPU types T4, L4, A100, H100).
- DB: Cloud SQL PostgreSQL HA.
- Storage: GCS. Queue: Pub/Sub. Cache: Memorystore. Monitoring: Cloud Monitoring. Secrets: Secret Manager.
- Regions: Jakarta (asia-southeast2), Singapore (asia-southeast1). GPU availability region-specific.

### Azure
- Compute: Container Apps / AKS.
- GPU: Azure ML managed endpoints (NC/ND series).
- DB: Azure Database for PostgreSQL Flexible Server HA.
- Storage: Blob. Queue: Service Bus. Cache: Azure Cache. Monitoring: Azure Monitor. Secrets: Key Vault.
- Regions: Indonesia Central (limited), Singapore (Southeast Asia).

## Recommendation
Primary: Google Cloud (Cloud Run + Vertex AI + Cloud SQL) for AI-first managed GPU and simpler ops; alternative AWS (ECS + SageMaker) for broader GPU SKU availability. Azure as fallback.

## Unresolved
- Exact GPU SKU availability/quota per region must be verified with provider consoles.
- Pricing estimates are indicative, not quotations.
