# Phase P4 — Model Routing

## Existing
- EntitlementPolicy + AIGateway execute with entitlement check.

## Proposed
- Route by task type, capability, availability, entitlement, latency, cost, hardware, data classification.
- CPU fallback where appropriate; no silent external fallback for sensitive data.
