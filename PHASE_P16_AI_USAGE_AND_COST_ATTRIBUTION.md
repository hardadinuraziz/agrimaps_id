# Phase P16 — AI Usage & Cost Attribution

## Implemented
- UsageLedger (idempotent), QuotaManager, PostgresUsageStore, ImmutableLedger.

## Gaps
- GPU/CPU seconds, tokens, memory not measured.
- Cost attribution not wired to inference.
