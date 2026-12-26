import os
import asyncio
import uuid

import pytest

from ai_platform.workers.background import BackgroundWorker
from ai_platform.workers.jobs import Job, JobState
from ai_platform.workers.postgres_store import PostgresJobStore


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="no DATABASE_URL")
def test_background_worker_executes():
    store = PostgresJobStore()
    job = Job(id=f"job_{uuid.uuid4()}", organization_id="o", feature="compute")
    job.state = JobState.QUEUED
    store.upsert(job)
    w = BackgroundWorker(store, interval=0.1, concurrency=2)
    w.register("compute", lambda p: {"v": 7})
    asyncio.run(w.run(max_iterations=2))
    got = store.get(job.id)
    assert got is not None and got.state == JobState.SUCCEEDED
    assert got.result == {"v": 7}
    assert w.heartbeat["status"] in ("HEALTHY", "BUSY")
