# Phase P2 — Network & Security Design

## Network
- VPC with public/private subnets across 2 AZs.
- Private service communication (NestJS <-> Python) via internal DNS.
- WAF + DDoS at edge.

## Security
- Least-privilege IAM.
- MFA for humans.
- Workload identity for services.
- Secrets in Secret Manager (not in code).
- KMS encryption at rest.
- Audit logging enabled.
- Resource tagging: env, owner, cost-center.
