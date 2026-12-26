# Phase P2 — IAM & Secrets Design

## IAM
- Separate roles: platform-admin, ai-engineer, ai-operator, finance, support, security-auditor.
- Workload identity for containers (no long-lived keys).

## Secrets
- DB credentials, internal service secret, API keys in Secret Manager.
- Rotation policy documented.

## Encryption
- KMS for at-rest; TLS for in-transit.
