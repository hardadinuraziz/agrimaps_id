# Phase P — Cloud Cost Model

## Assumptions
- Indicative pricing only; not quotations.
- Low/expected/high workload scenarios.

## Monthly Estimates (USD, expected scenario)
- App compute (managed containers): 300
- Postgres HA: 250
- Cache (Redis): 80
- Queue: 30
- GPU inference (managed, light): 400
- Object storage: 40
- Backup: 30
- Networking/egress: 60
- Observability: 50
- Secrets/KMS: 10
Total expected: ~1250/mo

## Cost per Inference
- Estimated $0.001-$0.01 depending on model/GPU.

## Cost per Customer Org
- Depends on usage; allocate via metering ledger.

## Risks
- GPU idle cost, egress, storage growth, quota limits.

## Reserved vs On-Demand
- Use on-demand initially; reserved instances once baseline stable.
