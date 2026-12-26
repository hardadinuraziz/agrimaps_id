import os
import uuid

import pytest

from ai_platform.workers.outbox import PostgresOutboxStore


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="no DATABASE_URL")
def test_retry_and_replay():
    store = PostgresOutboxStore()
    eid = store.insert("org1", "job.created", aggregate_id="job1")
    store.mark_failed(eid, "transient")
    n = store.retry_failed(max_attempts=3)
    assert n >= 1
    # move to DLQ then replay
    eid2 = store.insert("org1", "job.failed", aggregate_id="job2")
    dlq = store.move_to_dead_letter(eid2, "exhausted")
    new_id = store.replay_dead_letter(dlq)
    assert new_id is not None
