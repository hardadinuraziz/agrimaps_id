# Phase P2 — Landing Zone Architecture

## Provider
Proposed: Google Cloud (from P1). Requires approval.

## Environments
- dev, staging, prod (isolated projects/accounts).

## Regions
- Primary: Singapore (asia-southeast1). DR: Jakarta (asia-southeast2).

## Segmentation
- Public subnets: ingress/load balancer only.
- Private subnets: app, DB, cache, queue.
- No public DB/AI services.

## Reuse
- Existing docker-compose for local dev. No duplicate infra.
