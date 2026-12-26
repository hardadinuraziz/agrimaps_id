# Phase P7 — High Availability Architecture

## Proposed
- Multi-instance stateless app behind load balancer.
- Health/readiness probes.
- Graceful shutdown (SIGTERM).
- Circuit breakers, timeouts, retries.
- Degraded mode when AI unavailable.

## Targets
- RPO 15 min, RTO 2 hours (design targets, not verified).
