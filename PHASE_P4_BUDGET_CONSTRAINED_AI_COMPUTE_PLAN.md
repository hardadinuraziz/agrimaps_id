# Phase P4 — Budget-Constrained AI Compute Plan

## Constraints
- Max planning budget: USD 3,000/month.
- Target allocation: USD 2,640. Contingency: USD 300.
- No provisioning approved.

## Monthly Allocation
- App compute 500, DB 600, Redis/queue 150, GPU 450, storage/backup 180, network/edge 180, monitoring/security 160, DR 120, contingency 300. Total 2,640.

## Workload Scenarios
- Low: 50 GPU hours/mo, 10k AI jobs.
- Expected: 120 GPU hours/mo, 50k AI jobs.
- Peak: 200 GPU hours/mo, 100k AI jobs (may exceed GPU 450 budget → budget exception).

## CPU vs GPU Classification
- CPU: polygon validation, geospatial measurement, simple analytics, KPI.
- GPU: image classification, satellite NDVI deep models, LLM inference.

## Cost per AI Job
- CPU job: ~$0.0005. GPU job: ~$0.02-$0.05 depending on model.

## Cost per Tenant
- Allocated via metering ledger (usage * unit cost).

## Cost per Model
- Tracked in usage ledger by model_id.

## Idle GPU Cost
- Avoid persistent GPU endpoints; use on-demand/async/batch.

## Budget Alert Thresholds
- 50% (warning), 80% (throttle non-critical), 100% (hard-stop non-critical GPU jobs).

## Fallback when budget reached
- Queue non-critical GPU jobs, degrade to CPU fallback where possible, notify admin. No silent provider switch.

## Budget Exception
- Peak GPU scenario (200 GPU hours) may exceed 450 USD allocation; flag as budget exception requiring approval.
