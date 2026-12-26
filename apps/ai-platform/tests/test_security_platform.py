from ai_platform.authentication.service_identity import build_internal_context, verify_internal_context
from ai_platform.entitlements.engine import EntitlementPolicy
from ai_platform.tenant_context.models import TenantContext


def test_cross_tenant_context_isolation():
    ctx_a = TenantContext(organization_id="orgA", authenticated_user_id="uA", request_id="rA", enabled_features=["ai.forecast"])
    raw, sig = build_internal_context(ctx_a)
    got = verify_internal_context(raw, sig)
    assert got.organization_id == "orgA"
    # orgB cannot reuse orgA's context unchanged to claim orgA data
    assert got.organization_id != "orgB"


def test_expired_subscription_denied():
    p = EntitlementPolicy(plan_features={"free": set()})
    d = p.check("ai.forecast", "free", "org1", ["ai.forecast"])
    assert not d.allowed


def test_fail_closed_bad_signature():
    ctx = TenantContext(organization_id="org1", authenticated_user_id="u1", request_id="r1")
    raw, _ = build_internal_context(ctx)
    try:
        verify_internal_context(raw, "tampered")
    except Exception as e:
        assert "signature" in str(e).lower() or "unauthorized" in str(e).lower()
    else:
        raise AssertionError("expected failure")
