"""Bank transaction categorization AI service stub."""

from typing import Any


def categorize(transaction: dict[str, Any]) -> dict[str, Any]:
    """Stub categorization - returns uncategorized with zero confidence."""
    return {
        "transaction_id": transaction.get("id"),
        "suggested_category": "uncategorized",
        "confidence": 0.0,
        "model": "stub",
        "note": "AI categorization stub - model not trained yet.",
    }
