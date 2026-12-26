from __future__ import annotations

import os

import psycopg

from ai_platform.metering.ledger import UsageEvent


class PostgresUsageStore:
    def __init__(self, dsn: str | None = None) -> None:
        raw = dsn or os.getenv("DATABASE_URL", "")
        # strip Prisma-specific query params (e.g. ?schema=public)
        if "?" in raw:
            raw = raw.split("?")[0]
        self.dsn = raw
        self.conn = psycopg.connect(self.dsn)
        self.conn.execute(
            "CREATE TABLE IF NOT EXISTS ai_usage_events (id TEXT PRIMARY KEY, org TEXT NOT NULL, feature TEXT NOT NULL, qty DOUBLE PRECISION NOT NULL, key TEXT UNIQUE)"
        )
        self.conn.commit()

    def record(self, event: UsageEvent) -> bool:
        try:
            self.conn.execute(
                "INSERT INTO ai_usage_events (id, org, feature, qty, key) VALUES (%s,%s,%s,%s,%s)",
                (event.id, event.organization_id, event.feature, event.quantity, event.idempotency_key),
            )
            self.conn.commit()
            return True
        except psycopg.errors.UniqueViolation:
            self.conn.rollback()
            return False

    def total(self, org: str, feature: str) -> float:
        cur = self.conn.execute("SELECT COALESCE(SUM(qty),0) FROM ai_usage_events WHERE org=%s AND feature=%s", (org, feature))
        return float(cur.fetchone()[0])
