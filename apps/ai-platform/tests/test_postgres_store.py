import os
import uuid

import pytest

from ai_platform.metering.ledger import UsageEvent
from ai_platform.metering.postgres_store import PostgresUsageStore


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="no DATABASE_URL")
def test_postgres_idempotent():
    store = PostgresUsageStore()
    key = f"k_pg_{uuid.uuid4()}"
    e = UsageEvent(organization_id="o", feature="f", quantity=1.0, idempotency_key=key)
    assert store.record(e) is True
    assert store.record(e) is False
    assert store.total("o", "f") >= 1.0
