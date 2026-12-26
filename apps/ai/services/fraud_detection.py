"""Fraud detection AI service stub."""

from typing import Any


def detect(transaction: dict[str, Any]) -> dict[str, Any]:
    """Stub fraud detection - returns low risk."""
    return {
        "transaction_id": transaction.get("id"),
        "fraud_score": 0.0,
        "risk_level": "low",
        "flags": [],
        "model": "stub",
        "note": "Fraud detection stub - model not trained yet.",
    }
