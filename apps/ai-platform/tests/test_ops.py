from ai_platform.observability.metrics import MetricsRegistry
from ai_platform.observability.operator_roles import OperatorRole, permissions_for


def test_metrics():
    m = MetricsRegistry()
    m.inc("requests", 2)
    m.observe("latency", 0.1)
    snap = m.snapshot()
    assert snap["counters"]["requests"] == 2
    assert snap["latencies"]["latency"] == 1


def test_roles():
    p = permissions_for(OperatorRole.AI_ENGINEER)
    assert p.can_manage_models and not p.can_manage_tenants
