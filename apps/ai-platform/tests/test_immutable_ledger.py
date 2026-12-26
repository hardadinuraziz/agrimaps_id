from ai_platform.metering.immutable_ledger import EntryType, ImmutableLedger, LedgerEntry


def test_idempotent_post():
    ledger = ImmutableLedger()
    e = LedgerEntry(tenant_id="t1", amount_minor=100, idempotency_key="k1")
    a = ledger.post(e)
    b = ledger.post(e)
    assert a.id == b.id
    assert ledger.balance("t1") == 100


def test_reversal():
    ledger = ImmutableLedger()
    e = ledger.post(LedgerEntry(tenant_id="t1", amount_minor=100))
    rev = ledger.reverse(e.id, "error")
    assert rev is not None
    assert ledger.balance("t1") == 0


def test_no_update():
    ledger = ImmutableLedger()
    e = ledger.post(LedgerEntry(tenant_id="t1", amount_minor=50))
    # entries list should still contain original
    assert len(ledger.entries_for("t1")) == 1
