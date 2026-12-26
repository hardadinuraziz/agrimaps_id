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

app = FastAPI(
    title="AgriMap AI internal geospatial service",
    description=(
        "Deterministic geometry validation, WGS84 geodesic measurement, "
        "and coordinate transformation. This service does not make AI predictions."
    ),
    version="0.1.0",
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "AGRIMAP_CORS_ORIGINS",
        "http://127.0.0.1:3001,http://localhost:3001",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "agrimap-ai-geospatial", "mode": "deterministic"}


@app.post("/v1/geometry/validate")
def validate_geometry(request: GeometryRequest) -> dict[str, object]:
    try:
        return validate_polygon(request.geometry)
    except GeometryValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.post("/v1/geometry/measure")
def measure_geometry(request: GeometryRequest) -> dict[str, object]:
    try:
        return measure_polygon(request.geometry)
    except GeometryValidationError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error


@app.post("/v1/coordinates/transform")
def transform_coordinates(request: CoordinateTransformRequest) -> dict[str, object]:
    try:
        return transform_coordinate(
            request.coordinates,
            request.source_crs,
            request.target_crs,
        )
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
