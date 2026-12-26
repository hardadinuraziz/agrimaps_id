import os
import uuid

import pytest

from ai_platform.workers.dispatcher import OutboxDispatcher
from ai_platform.workers.outbox import PostgresOutboxStore


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="no DATABASE_URL")
def test_dispatcher_delivers():
    store = PostgresOutboxStore()
    eid = store.insert("org1", "job.created", aggregate_id="job1", payload={"x": 1})
    received = []

    def publisher(eid, payload):
        received.append((eid, payload))

    d = OutboxDispatcher(store, publisher)
    n = d.dispatch_once(limit=10)
    assert n >= 1
    assert any(r[0] == eid for r in received)
