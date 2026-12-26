from __future__ import annotations

from dataclasses import dataclass


@dataclass
class QuotaDecision:
    allowed: bool
    remaining: float
    reason: str


class QuotaManager:
    def __init__(self) -> None:
        self._limits: dict[tuple[str, str], float] = {}
        self._usage: dict[tuple[str, str], float] = {}

    def set_limit(self, organization_id: str, feature: str, limit: float) -> None:
        self._limits[(organization_id, feature)] = limit

    def reserve(self, organization_id: str, feature: str, amount: float = 1.0) -> QuotaDecision:
        key = (organization_id, feature)
        limit = self._limits.get(key, 0.0)
        used = self._usage.get(key, 0.0)
        if used + amount > limit:
            return QuotaDecision(False, max(0.0, limit - used), "quota exceeded")
        self._usage[key] = used + amount
        return QuotaDecision(True, limit - (used + amount), "reserved")

    def settle(self, organization_id: str, feature: str, actual: float, reserved: float) -> None:
        key = (organization_id, feature)
        used = self._usage.get(key, 0.0)
        # adjust: remove reserved, add actual
        self._usage[key] = max(0.0, used - reserved + actual)

    def release(self, organization_id: str, feature: str, amount: float) -> None:
        key = (organization_id, feature)
        self._usage[key] = max(0.0, self._usage.get(key, 0.0) - amount)
