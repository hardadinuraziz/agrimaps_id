import os
import uuid

import pytest

from ai_platform.workers.outbox import PostgresOutboxStore


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="no DATABASE_URL")
def test_outbox_insert_and_claim():
    store = PostgresOutboxStore()
    eid = store.insert("org1", "job.created", aggregate_id="job1", correlation_id="c1", payload={"a": 1})
    assert eid is not None
    claimed = store.claim_pending(limit=5)
    assert eid in claimed
    store.mark_delivered(eid)
    # move a fresh event to DLQ
    eid2 = store.insert("org1", "job.failed", aggregate_id="job2")
    dlq = store.move_to_dead_letter(eid2, "retry exhausted")
    assert dlq is not None
