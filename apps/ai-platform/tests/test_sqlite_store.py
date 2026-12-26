from ai_platform.metering.ledger import UsageEvent
from ai_platform.metering.sqlite_store import SqliteUsageStore


def test_sqlite_idempotent():
    store = SqliteUsageStore()
    e = UsageEvent(organization_id="o", feature="f", quantity=1.0, idempotency_key="k1")
    assert store.record(e) is True
    assert store.record(e) is False
    assert store.total("o", "f") == 1.0
