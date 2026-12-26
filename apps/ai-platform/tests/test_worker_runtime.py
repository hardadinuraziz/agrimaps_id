import os
import uuid

import pytest

from ai_platform.workers.jobs import Job, JobState
from ai_platform.workers.postgres_store import PostgresJobStore
from ai_platform.workers.runtime import WorkerRuntime


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="no DATABASE_URL")
def test_worker_executes_handler():
    store = PostgresJobStore()
    job = Job(id=f"job_{uuid.uuid4()}", organization_id="o", feature="compute")
    store.upsert(job)
    rt = WorkerRuntime(store)
    rt.register("compute", lambda p: {"result": 42})
    out = rt.claim_and_execute(job.id, {})
    assert out is not None and out.state == JobState.SUCCEEDED
    assert out.result == {"result": 42}
    got = store.get(job.id)
    assert got.state == JobState.SUCCEEDED
