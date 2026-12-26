from __future__ import annotations

import time
from typing import Callable

from ai_platform.workers.outbox import PostgresOutboxStore


class OutboxDispatcher:
    def __init__(self, store: PostgresOutboxStore, publisher: Callable[[str, dict], None]) -> None:
        self.store = store
        self.publisher = publisher

    def dispatch_once(self, limit: int = 10) -> int:
        ids = self.store.claim_pending(limit=limit)
        delivered = 0
        for eid in ids:
            # fetch payload
            cur = self.store.conn.execute("SELECT payload, tenant_id FROM ai_outbox_events WHERE id=%s", (eid,))
            row = cur.fetchone()
            payload = row[0] if row else {}
            tenant_id = row[1] if row else None
            try:
                self.publisher(eid, payload or {})
                self.store.mark_delivered(eid)
                delivered += 1
            except Exception as exc:  # noqa: BLE001
                self.store.mark_failed(eid, str(exc))
        return delivered
