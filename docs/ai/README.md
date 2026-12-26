# AI Service Documentation

AgriMap AI includes an AI services stub at `apps/ai` (FastAPI) providing placeholder endpoints for finance and agriculture AI features.

## Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Service info and endpoint list |
| `/health` | GET | Health check |
| `/ai/categorize` | POST | Categorize a bank transaction (stub) |
| `/ai/reconcile-suggest` | POST | Suggest reconciliation matches (stub) |
| `/ai/forecast` | POST | Forecast cash flow (stub) |
| `/ai/fraud-detect` | POST | Detect fraudulent transactions (stub) |
| `/ai/yield-forecast` | POST | Forecast crop yield (stub) |
| `/ai/ndvi-anomaly` | POST | Detect NDVI vegetation anomalies (stub) |
| `/ai/irrigation-recommendation` | POST | Irrigation recommendations (stub) |
| `/ai/disease-risk` | POST | Assess crop disease risk (stub) |
| `/ai/fertilizer-recommendation` | POST | Fertilizer recommendations (stub) |

All AI endpoints return `model: "stub"` with zero confidence and a note that the model is not trained yet.

## Run locally

```powershell
cd apps\ai
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

Or via Docker:

```powershell
docker build -t agrimap-ai-ai -f apps/ai/Dockerfile apps/ai
docker run -p 8000:8000 agrimap-ai-ai
```

## Limitations

- All responses are stubs; no trained models
- No raster/satellite ingestion, NDVI from real imagery, or predictions
- Do not expose publicly without authentication and authorization
