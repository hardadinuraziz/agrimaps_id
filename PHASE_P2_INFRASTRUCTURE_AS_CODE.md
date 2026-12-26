# Phase P2 — Infrastructure as Code

## Status
Provider not definitively approved; create provider-neutral plan only. No Terraform applied.

## Proposed module structure (when approved)
infrastructure/terraform/
  modules/network/
  modules/security/
  modules/compute/
  modules/database/
  modules/storage/
  modules/monitoring/
  environments/dev/
  environments/staging/
  environments/prod/

## Validation
- terraform fmt (when files exist)
- terraform validate (when configured)
- No apply without approval.
