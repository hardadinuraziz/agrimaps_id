from __future__ import annotations

import os
import json
import uuid
from datetime import datetime, timezone

import psycopg
from psycopg.types.json import Json


class PostgresOutboxStore:
    def __init__(self, dsn: str | None = None) -> None:
        raw = dsn or os.getenv("DATABASE_URL", "")
        if "?" in raw:
            raw = raw.split("?")[0]
        self.conn = psycopg.connect(raw)
        self.conn.execute(
            """CREATE TABLE IF NOT EXISTS ai_outbox_events (
                id TEXT PRIMARY KEY,
                tenant_id TEXT NOT NULL,
                event_type TEXT NOT NULL,
                aggregate_id TEXT,
                correlation_id TEXT,
                payload JSONB,
                status TEXT NOT NULL DEFAULT 'pending',
                attempts INT DEFAULT 0,
                last_error TEXT,
                lease_until TIMESTAMPTZ,
                created_at TIMESTAMPTZ DEFAULT NOW(),
                delivered_at TIMESTAMPTZ
            )"""
        )
        self.conn.execute(
            """CREATE TABLE IF NOT EXISTS ai_dead_letter (
                id TEXT PRIMARY KEY,
                outbox_event_id TEXT,
                tenant_id TEXT NOT NULL,
                reason TEXT,
                metadata JSONB,
                created_at TIMESTAMPTZ DEFAULT NOW()
            )"""
        )
        self.conn.commit()

    def insert(self, tenant_id: str, event_type: str, aggregate_id: str | None = None, correlation_id: str | None = None, payload: dict | None = None) -> str:
        eid = str(uuid.uuid4())
        self.conn.execute(
            "INSERT INTO ai_outbox_events (id, tenant_id, event_type, aggregate_id, correlation_id, payload) VALUES (%s,%s,%s,%s,%s,%s)",
            (eid, tenant_id, event_type, aggregate_id, correlation_id, Json(payload or {})),
        )
        self.conn.commit()
        return eid

    def claim_pending(self, limit: int = 10) -> list[dict]:
        cur = self.conn.execute(
            """SELECT id FROM ai_outbox_events WHERE status='pending' AND (lease_until IS NULL OR lease_until < NOW())
               ORDER BY created_at LIMIT %s FOR UPDATE SKIP LOCKED""",
            (limit,),
        )
        ids = [r[0] for r in cur.fetchall()]
        if ids:
            self.conn.execute(
                "UPDATE ai_outbox_events SET status='claimed', lease_until=NOW()+INTERVAL '30 seconds', attempts=attempts+1 WHERE id=ANY(%s)",
                (ids,),
            )
            self.conn.commit()
        return ids

    def mark_delivered(self, event_id: str) -> None:
        self.conn.execute("UPDATE ai_outbox_events SET status='delivered', delivered_at=NOW() WHERE id=%s", (event_id,))
        self.conn.commit()

    def mark_failed(self, event_id: str, error: str) -> None:
        self.conn.execute("UPDATE ai_outbox_events SET status='failed', last_error=%s WHERE id=%s", (error, event_id))
        self.conn.commit()

    def move_to_dead_letter(self, event_id: str, reason: str) -> str:
        cur = self.conn.execute("SELECT tenant_id, payload FROM ai_outbox_events WHERE id=%s", (event_id,))
        row = cur.fetchone()
        tenant_id = row[0] if row else "unknown"
        dlq_id = str(__import__("uuid").uuid4())
        self.conn.execute(
            "INSERT INTO ai_dead_letter (id, outbox_event_id, tenant_id, reason, metadata) VALUES (%s,%s,%s,%s,%s)",
            (dlq_id, event_id, tenant_id, reason, Json(row[1]) if row else None),
        )
        self.conn.execute("UPDATE ai_outbox_events SET status='dead_lettered' WHERE id=%s", (event_id,))
        self.conn.commit()
        return dlq_id

    def retry_failed(self, max_attempts: int = 3) -> int:
        cur = self.conn.execute(
            "SELECT id, attempts FROM ai_outbox_events WHERE status='failed' AND attempts < %s",
            (max_attempts,),
        )
        ids = [r[0] for r in cur.fetchall()]
        if ids:
            self.conn.execute(
                "UPDATE ai_outbox_events SET status='pending', lease_until=NULL WHERE id=ANY(%s)",
                (ids,),
            )
            self.conn.commit()
        return len(ids)

    def replay_dead_letter(self, dlq_id: str) -> str | None:
        cur = self.conn.execute("SELECT outbox_event_id, tenant_id FROM ai_dead_letter WHERE id=%s", (dlq_id,))
        row = cur.fetchone()
        if not row:
            return None
        # create new outbox event for replay
        new_id = self.insert(row[1], "replay", aggregate_id=row[0])
        return new_id
