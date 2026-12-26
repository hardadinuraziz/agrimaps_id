# Phase P14 — Database Handoff

## Requirements
- PostgreSQL + PostGIS.
- Prisma ORM 8 (no @prisma/client).
- Additive migrations only.
- Connection pooling.
- Backup/restore procedure.
- Tenant isolation validation.

## Do not
- Reset/drop DB.
- Run prod migrations without approval.
