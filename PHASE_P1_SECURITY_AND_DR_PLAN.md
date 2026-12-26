# Phase P1 — Security & DR Plan

## Security
- Tenant-aware auth (existing RBAC).
- Internal service auth (HMAC context).
- TLS in transit, encryption at rest.
- Secrets in Secret Manager.
- Audit logging.
- Rate limiting + quota enforcement.

## DR
- Multi-AZ DB, cross-region backup.
- RPO/RTO documented.
- Deployment rollback via container revisions.
- Incident response playbook (proposed).

## Requires approval
- No paid infra provisioned.
- No production DNS changes.
