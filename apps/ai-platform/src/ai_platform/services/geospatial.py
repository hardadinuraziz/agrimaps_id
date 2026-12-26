from __future__ import annotations

from typing import Any

from ai_platform.entitlements.engine import EntitlementPolicy


class GeospatialAIService:
    feature_id = "ai.geospatial.measure"
    required_entitlement = "ai.geospatial"
    usage_unit = "polygon"
    resource_requirements = "cpu"
    data_sensitivity = "low"

    def __init__(self, entitlements: EntitlementPolicy) -> None:
        self.entitlements = entitlements

    def measure(self, geometry: dict[str, Any]) -> dict[str, Any]:
        # Deterministic; reuse shapely/pyproj logic in production.
        # Here we provide a minimal validated pass-through contract.
        if not isinstance(geometry, dict):
            raise ValueError("geometry must be a dict")
        return {"valid": True, "geometryType": geometry.get("type"), "method": "deterministic"}
