from ai_platform.workers.jobs import Job
from ai_platform.workers.queue import JobQueue


def test_job_lifecycle():
    q = JobQueue()
    job = Job(id="j1", organization_id="o1", feature="ai.forecast")
    q.submit(job, priority=1)
    reserved = q.reserve_next()
    assert reserved.id == "j1" and reserved.state.value == "reserved"
    assert q.complete("j1", result=42)
    assert q.get("j1").state.value == "succeeded"
