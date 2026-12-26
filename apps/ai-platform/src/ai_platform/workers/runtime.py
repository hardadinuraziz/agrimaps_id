from __future__ import annotations

import os
import uuid
import time
from typing import Callable, Dict

from ai_platform.workers.jobs import Job, JobState
from ai_platform.workers.postgres_store import PostgresJobStore


class WorkerRuntime:
    def __init__(self, store: PostgresJobStore, handlers: Dict[str, Callable[[dict], Any]] | None = None, worker_id: str | None = None) -> None:
        self.store = store
        self.handlers = handlers or {}
        self.worker_id = worker_id or str(uuid.uuid4())
        self._running = True

    def register(self, job_type: str, handler: Callable[[dict], Any]) -> None:
        self.handlers[job_type] = handler

    def claim_and_execute(self, job_id: str, payload: dict | None = None) -> Job | None:
        job = self.store.get(job_id)
        if job is None:
            return None
        handler = self.handlers.get(job.feature)
        if handler is None:
            job.state = JobState.FAILED
            job.error = "no handler"
            self.store.upsert(job)
            return job
        job.state = JobState.RUNNING
        self.store.upsert(job)
        try:
            result = handler(payload or {})
            job.state = JobState.SUCCEEDED
            job.result = result
        except Exception as exc:  # noqa: BLE001
            job.state = JobState.FAILED
            job.error = str(exc)
        self.store.upsert(job)
        return job

    def stop(self) -> None:
        self._running = False
