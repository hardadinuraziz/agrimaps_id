from __future__ import annotations

import heapq
from dataclasses import dataclass, field
from typing import Any

from .jobs import Job, JobState


@dataclass(order=True)
class _QueuedItem:
    priority: int
    sequence: int
    job: Job = field(compare=False)


class JobQueue:
    def __init__(self) -> None:
        self._heap: list[_QueuedItem] = []
        self._seq = 0
        self._jobs: dict[str, Job] = {}

    def submit(self, job: Job, priority: int = 5) -> Job:
        job.state = JobState.QUEUED
        self._jobs[job.id] = job
        heapq.heappush(self._heap, _QueuedItem(priority=priority, sequence=self._seq, job=job))
        self._seq += 1
        return job

    def reserve_next(self) -> Job | None:
        while self._heap:
            item = heapq.heappop(self._heap)
            job = item.job
            if job.state == JobState.QUEUED:
                job.state = JobState.RESERVED
                return job
        return None

    def get(self, job_id: str) -> Job | None:
        return self._jobs.get(job_id)

    def complete(self, job_id: str, result: Any = None) -> bool:
        job = self._jobs.get(job_id)
        if job is None:
            return False
        job.state = JobState.SUCCEEDED
        job.result = result
        return True

    def fail(self, job_id: str, error: str) -> bool:
        job = self._jobs.get(job_id)
        if job is None:
            return False
        job.state = JobState.FAILED
        job.error = error
        return True
