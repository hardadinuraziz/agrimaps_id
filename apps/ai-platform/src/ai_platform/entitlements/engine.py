from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class EntitlementDecision:
    allowed: bool
    reason: str
    feature: str


@dataclass
class EntitlementPolicy:
    plan_features: dict[str, set[str]] = field(default_factory=dict)
    org_overrides: dict[str, set[str]] = field(default_factory=dict)
    org_denials: dict[str, set[str]] = field(default_factory=dict)

    def features_for(self, plan_id: str | None, organization_id: str) -> set[str]:
        base = set(self.plan_features.get(plan_id or "", set()))
        base |= self.org_overrides.get(organization_id, set())
        base -= self.org_denials.get(organization_id, set())
        return base

    def check(self, feature: str, plan_id: str | None, organization_id: str, context_features: list[str]) -> EntitlementDecision:
        # Fail-closed: context must also declare feature
        if feature not in context_features:
            return EntitlementDecision(False, "feature not in verified context", feature)
        allowed_set = self.features_for(plan_id, organization_id)
        if feature in allowed_set:
            return EntitlementDecision(True, "allowed", feature)
        return EntitlementDecision(False, "not entitled under plan", feature)
