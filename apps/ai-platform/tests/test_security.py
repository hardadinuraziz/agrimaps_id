from ai_platform.authentication.service_identity import build_internal_context, verify_internal_context
from ai_platform.tenant_context.models import TenantContext


def test_roundtrip():
    ctx = TenantContext(organization_id="org1", authenticated_user_id="u1", request_id="r1", enabled_features=["ai.forecast"])
    raw, sig = build_internal_context(ctx)
    got = verify_internal_context(raw, sig)
    assert got.organization_id == "org1"
    assert got.has_feature("ai.forecast")


def test_bad_signature():
    ctx = TenantContext(organization_id="org1", authenticated_user_id="u1", request_id="r1")
    raw, _ = build_internal_context(ctx)
    try:
        verify_internal_context(raw, "bad")
    except Exception as e:
        assert "signature" in str(e).lower() or "unauthorized" in str(e).lower()
    else:
        raise AssertionError("expected failure")
