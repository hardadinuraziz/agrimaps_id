from __future__ import annotations

from typing import Any


class SatelliteAIService:
    feature_id = "ai.satellite.ndvi"
    required_entitlement = "ai.satellite"
    usage_unit = "image"
    resource_requirements = "cpu"
    data_sensitivity = "medium"

    def ndvi(self, red: float, nir: float) -> float:
        denom = nir + red
        if denom == 0:
            return 0.0
        return (nir - red) / denom
