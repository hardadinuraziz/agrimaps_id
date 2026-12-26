import os
import uuid

import pytest

from ai_platform.workers.jobs import Job, JobState
from ai_platform.workers.postgres_store import PostgresJobStore


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="no DATABASE_URL")
def test_postgres_job_persist():
    store = PostgresJobStore()
    job = Job(id=f"job_{uuid.uuid4()}", organization_id="o", feature="f")
    store.upsert(job)
    got = store.get(job.id)
    assert got is not None and got.id == job.id
    job.state = JobState.SUCCEEDED
    store.upsert(job)
    got2 = store.get(job.id)
    assert got2.state == JobState.SUCCEEDED
