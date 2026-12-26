from __future__ import annotations

import sqlite3
from pathlib import Path

from ai_platform.metering.ledger import UsageEvent


class SqliteUsageStore:
    def __init__(self, db_path: str = ":memory:") -> None:
        self.conn = sqlite3.connect(db_path, check_same_thread=False)
        self.conn.execute(
            "CREATE TABLE IF NOT EXISTS usage_events (id TEXT PRIMARY KEY, org TEXT, feature TEXT, qty REAL, key TEXT UNIQUE)"
        )
        self.conn.commit()

    def record(self, event: UsageEvent) -> bool:
        try:
            self.conn.execute(
                "INSERT INTO usage_events (id, org, feature, qty, key) VALUES (?,?,?,?,?)",
                (event.id, event.organization_id, event.feature, event.quantity, event.idempotency_key),
            )
            self.conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False

    def total(self, org: str, feature: str) -> float:
        cur = self.conn.execute("SELECT COALESCE(SUM(qty),0) FROM usage_events WHERE org=? AND feature=?", (org, feature))
        return float(cur.fetchone()[0])
