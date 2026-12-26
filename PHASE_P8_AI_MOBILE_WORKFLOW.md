# Phase P8 — AI Mobile Workflow

## Existing
- AIPredictionsScreen, cropIntelligence service, sync engine.

## Flow
1. Select feature → backend validates entitlement/quota.
2. Async job submitted → job id returned.
3. Status sync + push notification.
4. Retrieve authorized result.

## Gaps
- Push notification wiring partial.
