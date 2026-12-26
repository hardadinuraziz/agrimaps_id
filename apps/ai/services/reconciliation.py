"""Reconciliation suggestion AI service stub."""

from typing import Any


def suggest(reconciliation: dict[str, Any]) -> dict[str, Any]:
    """Stub reconciliation suggestions - returns empty list."""
    return {
        "reconciliation_id": reconciliation.get("id"),
        "suggestions": [],
        "model": "stub",
        "note": "Reconciliation suggestion stub - model not trained yet.",
    }
