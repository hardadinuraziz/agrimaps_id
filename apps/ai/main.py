import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from agrimap_ai.geospatial import (
    GeometryValidationError,
    measure_polygon,
    transform_coordinate,
    validate_polygon,
)
from agrimap_ai.schemas import CoordinateTransformRequest, GeometryRequest

app = FastAPI(title="AgriMap AI Geospatial & Intelligence Services", version="0.1.0")

allowed_origins_env = os.getenv(
    "AGRIMAP_CORS_ORIGINS",
    "http://127.0.0.1:3001,http://localhost:3001",
)
allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins or ["http://127.0.0.1:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "healthy", "service": "agrimap-geospatial-and-ai"}


@app.get("/")
async def root():
    return {
        "service": "AgriMap AI Geospatial & Intelligence Services",
        "version": "0.1.0",
        "endpoints": [
            "/health",
            "/v1/geometry/validate",
            "/v1/geometry/measure",
            "/v1/coordinates/transform",
            "/ai/categorize",
            "/ai/reconcile-suggest",
            "/ai/forecast",
            "/ai/fraud-detect",
            "/ai/yield-forecast",
            "/ai/ndvi-anomaly",
            "/ai/irrigation-recommendation",
            "/ai/disease-risk",
            "/ai/fertilizer-recommendation",
        ],
    }


@app.post("/v1/geometry/validate")
async def validate_geometry(request: GeometryRequest) -> dict[str, object]:
    try:
        return validate_polygon(request.geometry)
    except GeometryValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.post("/v1/geometry/measure")
async def measure_geometry(request: GeometryRequest) -> dict[str, object]:
    try:
        return measure_polygon(request.geometry)
    except GeometryValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.post("/v1/coordinates/transform")
async def transform_coordinates(request: CoordinateTransformRequest) -> dict[str, object]:
    try:
        return transform_coordinate(
            request.coordinates,
            request.source_crs,
            request.target_crs,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.post("/ai/categorize")
async def categorize_transaction(payload: dict):
    """Stub: categorize a bank transaction using AI."""
    return {
        "transaction_id": payload.get("transaction_id"),
        "suggested_category": "uncategorized",
        "confidence": 0.0,
        "model": "stub",
        "note": "AI categorization stub - model not trained yet.",
    }


@app.post("/ai/reconcile-suggest")
async def suggest_reconciliation(payload: dict):
    """Stub: suggest reconciliation matches for bank transactions."""
    return {
        "reconciliation_id": payload.get("reconciliation_id"),
        "suggestions": [],
        "model": "stub",
        "note": "Reconciliation suggestion stub - model not trained yet.",
    }


@app.post("/ai/forecast")
async def forecast_cash_flow(payload: dict):
    """Stub: forecast cash flow based on historical data."""
    return {
        "forecast_period": payload.get("period", "30d"),
        "predicted_inflow": 0,
        "predicted_outflow": 0,
        "confidence_interval": [0, 0],
        "model": "stub",
        "note": "Cash flow forecast stub - model not trained yet.",
    }


@app.post("/ai/fraud-detect")
async def detect_fraud(payload: dict):
    """Stub: detect potentially fraudulent transactions."""
    return {
        "transaction_id": payload.get("transaction_id"),
        "fraud_score": 0.0,
        "risk_level": "low",
        "flags": [],
        "model": "stub",
        "note": "Fraud detection stub - model not trained yet.",
    }


@app.post("/ai/yield-forecast")
async def forecast_yield(payload: dict):
    """Stub: forecast crop yield for a field."""
    return {
        "field_id": payload.get("field_id"),
        "crop_cycle_id": payload.get("crop_cycle_id"),
        "predicted_yield": 0.0,
        "unit": payload.get("unit", "kg/ha"),
        "confidence": 0.0,
        "confidence_interval": [0.0, 0.0],
        "model": "stub",
        "note": "Yield forecast stub - model not trained yet.",
    }


@app.post("/ai/ndvi-anomaly")
async def detect_ndvi_anomaly(payload: dict):
    """Stub: detect vegetation anomalies from NDVI data."""
    return {
        "field_id": payload.get("field_id"),
        "current_ndvi": payload.get("current_ndvi"),
        "baseline_ndvi": payload.get("baseline_ndvi"),
        "deviation": 0.0,
        "severity": "low",
        "type": "vegetation_stress",
        "model": "stub",
        "note": "NDVI anomaly detection stub - model not trained yet.",
    }


@app.post("/ai/irrigation-recommendation")
async def recommend_irrigation(payload: dict):
    """Stub: generate irrigation recommendations."""
    return {
        "field_id": payload.get("field_id"),
        "crop_type": payload.get("crop_type"),
        "soil_moisture": payload.get("soil_moisture"),
        "weather_forecast": payload.get("weather_forecast"),
        "recommended_irrigation_mm": 0.0,
        "timing": "as_needed",
        "confidence": 0.0,
        "model": "stub",
        "note": "Irrigation recommendation stub - model not trained yet.",
    }


@app.post("/ai/disease-risk")
async def assess_disease_risk(payload: dict):
    """Stub: assess disease risk for a crop."""
    return {
        "field_id": payload.get("field_id"),
        "crop_type": payload.get("crop_type"),
        "ndvi": payload.get("ndvi"),
        "weather_conditions": payload.get("weather_conditions"),
        "risk_level": "low",
        "risk_score": 0.0,
        "potential_diseases": [],
        "model": "stub",
        "note": "Disease risk assessment stub - model not trained yet.",
    }


@app.post("/ai/fertilizer-recommendation")
async def recommend_fertilizer(payload: dict):
    """Stub: generate fertilizer recommendations."""
    return {
        "field_id": payload.get("field_id"),
        "crop_type": payload.get("crop_type"),
        "soil_analysis": payload.get("soil_analysis"),
        "recommended_npk": {"n": 0.0, "p": 0.0, "k": 0.0},
        "recommended_amount_kg_per_ha": 0.0,
        "timing": "pre_planting",
        "confidence": 0.0,
        "model": "stub",
        "note": "Fertilizer recommendation stub - model not trained yet.",
    }
