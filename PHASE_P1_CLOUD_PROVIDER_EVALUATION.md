# Phase P1 — Cloud Provider Evaluation

## Existing
- No cloud provider selected.

## Comparison (Jakarta/Singapore)
- AWS: ECS Fargate, SageMaker, RDS Multi-AZ, S3, SQS, ElastiCache, CloudWatch, KMS. Jakarta (ap-southeast-3) limited; Singapore full. GPU SKUs region-specific.
- GCP: Cloud Run, Vertex AI, Cloud SQL, GCS, Pub/Sub, Memorystore, Cloud Monitoring, Secret Manager. Jakarta (asia-southeast2) + Singapore. Vertex AI GPU region-specific.
- Azure: Container Apps/AKS, Azure ML, Flexible Server, Blob, Service Bus, Azure Cache, Monitor, Key Vault. Indonesia Central (limited), Southeast Asia.

## Recommendation
Proposed: Google Cloud primary (Vertex AI managed GPU + Cloud Run + Cloud SQL), AWS alternative. Requires external validation of GPU SKU/quota per region.

## GPU Feasibility
Requires external validation; managed GPU endpoints region-specific.
