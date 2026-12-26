from ai_platform.metering.ledger import UsageEvent, UsageLedger
from ai_platform.quotas.manager import QuotaManager


def test_idempotent():
    ledger = UsageLedger()
    e = UsageEvent(organization_id="o", feature="f", idempotency_key="k1")
    ledger.record(e)
    ledger.record(e)
    assert ledger.total("o", "f") == 1.0


def test_quota():
    qm = QuotaManager()
    qm.set_limit("o", "f", 5)
    assert qm.reserve("o", "f", 3).allowed
    assert not qm.reserve("o", "f", 3).allowed
    qm.release("o", "f", 3)
    assert qm.reserve("o", "f", 3).allowed
