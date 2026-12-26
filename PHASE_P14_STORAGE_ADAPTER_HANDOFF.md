# Phase P14 — Storage Adapter Handoff

## Existing
- Tenant path helper (storage/paths.py).
- No object storage abstraction.

## Proposed
- Provider-neutral storage interface (upload/download/delete/metadata/signed URL).
- Local storage for dev/test.
- Adapters for S3/GCS/Azure Blob (not provisioned).
