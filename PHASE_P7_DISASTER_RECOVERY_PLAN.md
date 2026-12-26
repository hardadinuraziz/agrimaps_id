# Phase P7 — Disaster Recovery Plan

## Design
- Primary: Singapore. DR: Jakarta (backup-based, not active-active).
- DB recovery via backup restore.
- App redeployment via containers.
- Model artifact recovery from object storage.

## Cost
- Backup-based recovery cheapest. Warm standby / active-active exceed budget.

## Targets
- RPO 15 min, RTO 2 hours (design targets, not verified).
