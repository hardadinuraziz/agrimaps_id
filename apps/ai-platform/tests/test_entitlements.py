from ai_platform.entitlements.engine import EntitlementPolicy


def test_allowed():
    p = EntitlementPolicy(plan_features={"pro": {"ai.forecast"}})
    d = p.check("ai.forecast", "pro", "org1", ["ai.forecast"])
    assert d.allowed


def test_fail_closed_context():
    p = EntitlementPolicy(plan_features={"pro": {"ai.forecast"}})
    d = p.check("ai.forecast", "pro", "org1", [])
    assert not d.allowed


def test_org_override():
    p = EntitlementPolicy(plan_features={"free": set()}, org_overrides={"org1": {"ai.forecast"}})
    d = p.check("ai.forecast", "free", "org1", ["ai.forecast"])
    assert d.allowed


def test_org_denial():
    p = EntitlementPolicy(plan_features={"pro": {"ai.forecast"}}, org_denials={"org1": {"ai.forecast"}})
    d = p.check("ai.forecast", "pro", "org1", ["ai.forecast"])
    assert not d.allowed
