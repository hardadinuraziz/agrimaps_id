from __future__ import annotations

import asyncio
import uuid
import time
from typing import Callable, Dict

from ai_platform.workers.jobs import Job, JobState
from ai_platform.workers.postgres_store import PostgresJobStore


class BackgroundWorker:
    def __init__(self, store: PostgresJobStore, handlers: Dict[str, Callable[[dict], Any]] | None = None, worker_id: str | None = None, interval: float = 0.5, concurrency: int = 2) -> None:
        self.store = store
        self.handlers = handlers or {}
        self.worker_id = worker_id or str(uuid.uuid4())
        self.interval = interval
        self.concurrency = concurrency
        self._running = True
        self.heartbeat: dict = {"worker_id": self.worker_id, "status": "STARTING", "started_at": time.time(), "last_heartbeat": time.time(), "current_jobs": 0}

    def register(self, job_type: str, handler: Callable[[dict], Any]) -> None:
        self.handlers[job_type] = handler

    def heartbeat_update(self, status: str, current_jobs: int = 0) -> None:
        self.heartbeat["status"] = status
        self.heartbeat["current_jobs"] = current_jobs
        self.heartbeat["last_heartbeat"] = time.time()

    async def run(self, max_iterations: int | None = None) -> None:
        self.heartbeat_update("HEALTHY")
        iters = 0
        while self._running and (max_iterations is None or iters < max_iterations):
            iters += 1
            # claim pending jobs by scanning (simple)
            cur = self.store.conn.execute("SELECT id FROM ai_jobs WHERE state='queued' ORDER BY created_at LIMIT %s", (self.concurrency,))
            ids = [r[0] for r in cur.fetchall()]
            for jid in ids:
                job = self.store.get(jid)
                if job is None:
                    continue
                handler = self.handlers.get(job.feature)
                if handler is None:
                    job.state = JobState.FAILED
                    job.error = "no handler"
                    self.store.upsert(job)
                    continue
                job.state = JobState.RUNNING
                self.store.upsert(job)
                self.heartbeat_update("BUSY", 1)
                try:
                    result = handler({})
                    job.state = JobState.SUCCEEDED
                    job.result = result
                except Exception as exc:  # noqa: BLE001
                    job.state = JobState.FAILED
                    job.error = str(exc)
                self.store.upsert(job)
                self.heartbeat_update("HEALTHY", 0)
            await asyncio.sleep(self.interval)

    def stop(self) -> None:
        self._running = False
        self.heartbeat_update("STOPPING")
