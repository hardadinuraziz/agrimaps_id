# Phase P13 — Durable Queue Architecture

## Status
NOT IMPLEMENTED. Current JobQueue is in-memory.

## Proposed
- Postgres-backed job table with state, retry, dead-letter, lease, heartbeat.

## Blockers
- Requires DB migration (additive).
