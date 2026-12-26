"""Cash flow forecasting AI service stub."""

from typing import Any


def forecast(payload: dict[str, Any]) -> dict[str, Any]:
    """Stub cash flow forecast - returns zeros."""
    return {
        "forecast_period": payload.get("period", "30d"),
        "predicted_inflow": 0,
        "predicted_outflow": 0,
        "confidence_interval": [0, 0],
        "model": "stub",
        "note": "Cash flow forecast stub - model not trained yet.",
    }
