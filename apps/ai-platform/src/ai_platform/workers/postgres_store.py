from __future__ import annotations

import os
import json
import uuid
from datetime import datetime, timezone

import psycopg

from ai_platform.workers.jobs import Job, JobState


class PostgresJobStore:
    def __init__(self, dsn: str | None = None) -> None:
        raw = dsn or os.getenv("DATABASE_URL", "")
        if "?" in raw:
            raw = raw.split("?")[0]
        self.conn = psycopg.connect(raw)
        self.conn.execute(
            """CREATE TABLE IF NOT EXISTS ai_jobs (
                id TEXT PRIMARY KEY,
                organization_id TEXT NOT NULL,
                feature TEXT NOT NULL,
                state TEXT NOT NULL,
                progress DOUBLE PRECISION DEFAULT 0,
                result JSONB,
                error TEXT,
                model_version TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            )"""
        )
        self.conn.commit()

    def upsert(self, job: Job) -> None:
        self.conn.execute(
            """INSERT INTO ai_jobs (id, organization_id, feature, state, progress, result, error, model_version, updated_at)
               VALUES (%s,%s,%s,%s,%s,%s,%s,%s,NOW())
               ON CONFLICT (id) DO UPDATE SET state=EXCLUDED.state, progress=EXCLUDED.progress,
               result=EXCLUDED.result, error=EXCLUDED.error, model_version=EXCLUDED.model_version, updated_at=NOW()""",
            (job.id, job.organization_id, job.feature, job.state.value, job.progress,
             json.dumps(job.result) if job.result is not None else None, job.error, job.model_version),
        )
        self.conn.commit()

    def get(self, job_id: str) -> Job | None:
        cur = self.conn.execute("SELECT id, organization_id, feature, state, progress, result, error, model_version FROM ai_jobs WHERE id=%s", (job_id,))
        row = cur.fetchone()
        if not row:
            return None
        job = Job(id=row[0], organization_id=row[1], feature=row[2])
        job.state = JobState(row[3])
        job.progress = row[4] or 0.0
        job.result = row[5]
        job.error = row[6]
        job.model_version = row[7]
        return job
