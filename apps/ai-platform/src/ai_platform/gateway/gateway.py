from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

from ai_platform.entitlements.engine import EntitlementPolicy
from ai_platform.metering.ledger import UsageEvent, UsageLedger
from ai_platform.quotas.manager import QuotaManager
from ai_platform.tenant_context.models import TenantContext


@dataclass
class GatewayResult:
    ok: bool
    value: Any = None
    error: str | None = None


class AIGateway:
    def __init__(self, entitlements: EntitlementPolicy, quotas: QuotaManager, ledger: UsageLedger) -> None:
        self.entitlements = entitlements
        self.quotas = quotas
        self.ledger = ledger

    def execute(self, ctx: TenantContext, feature: str, runner: Callable[[], Any], amount: float = 1.0) -> GatewayResult:
        decision = self.entitlements.check(feature, ctx.plan_id, ctx.organization_id, ctx.enabled_features)
        if not decision.allowed:
            return GatewayResult(False, error=f"entitlement denied: {decision.reason}")
        q = self.quotas.reserve(ctx.organization_id, feature, amount)
        if not q.allowed:
            return GatewayResult(False, error=f"quota exceeded: {q.reason}")
        try:
            value = runner()
        except Exception as exc:  # noqa: BLE001
            self.quotas.release(ctx.organization_id, feature, amount)
            return GatewayResult(False, error=str(exc))
        self.quotas.settle(ctx.organization_id, feature, amount, amount)
        self.ledger.record(UsageEvent(organization_id=ctx.organization_id, feature=feature, quantity=amount, idempotency_key=ctx.request_id))
        return GatewayResult(True, value=value)
