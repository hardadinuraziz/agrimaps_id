from ai_platform.entitlements.engine import EntitlementPolicy
from ai_platform.gateway.gateway import AIGateway
from ai_platform.metering.ledger import UsageLedger
from ai_platform.quotas.manager import QuotaManager
from ai_platform.tenant_context.models import TenantContext


def test_gateway_success():
    ent = EntitlementPolicy(plan_features={"pro": {"ai.forecast"}})
    qm = QuotaManager()
    qm.set_limit("org1", "ai.forecast", 10)
    ledger = UsageLedger()
    gw = AIGateway(ent, qm, ledger)
    ctx = TenantContext(organization_id="org1", authenticated_user_id="u1", plan_id="pro", request_id="r1", enabled_features=["ai.forecast"])
    res = gw.execute(ctx, "ai.forecast", lambda: 42)
    assert res.ok and res.value == 42
    assert ledger.total("org1", "ai.forecast") == 1.0


def test_gateway_denied_entitlement():
    ent = EntitlementPolicy(plan_features={"free": set()})
    qm = QuotaManager()
    ledger = UsageLedger()
    gw = AIGateway(ent, qm, ledger)
    ctx = TenantContext(organization_id="org1", authenticated_user_id="u1", plan_id="free", request_id="r2", enabled_features=["ai.forecast"])
    res = gw.execute(ctx, "ai.forecast", lambda: 42)
    assert not res.ok
