# Phase P7 — Backup & Restore Policy

## Scope
- PostgreSQL, object storage, model artifacts, registry metadata, config, audit records.

## Policy
- Daily full + continuous WAL (when managed).
- Retention 30 days.
- Encrypted at rest.
- Integrity verification via restore test (not yet performed).

## Status
Proposed. Backup not yet validated.
