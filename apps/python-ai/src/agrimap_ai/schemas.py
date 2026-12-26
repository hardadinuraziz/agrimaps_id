from typing import Any

from pydantic import BaseModel, ConfigDict, Field, FiniteFloat


class GeometryRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    geometry: dict[str, Any] = Field(
        description="GeoJSON Polygon or MultiPolygon geometry in WGS84 (EPSG:4326)."
    )


class CoordinateTransformRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    coordinates: tuple[FiniteFloat, FiniteFloat]
    source_crs: str = Field(pattern=r"^EPSG:\d{1,5}$", examples=["EPSG:4326"])
    target_crs: str = Field(pattern=r"^EPSG:\d{1,5}$", examples=["EPSG:3857"])
