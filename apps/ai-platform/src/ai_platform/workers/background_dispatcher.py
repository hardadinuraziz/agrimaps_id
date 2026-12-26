from __future__ import annotations

import asyncio
import random
from typing import Callable

from ai_platform.workers.outbox import PostgresOutboxStore


class BackgroundDispatcher:
    def __init__(self, store: PostgresOutboxStore, publisher: Callable[[str, dict], None], interval: float = 1.0, max_attempts: int = 5) -> None:
        self.store = store
        self.publisher = publisher
        self.interval = interval
        self.max_attempts = max_attempts
        self._running = False

    async def run(self) -> None:
        self._running = True
        while self._running:
            try:
                ids = self.store.claim_pending(limit=10)
                for eid in ids:
                    cur = self.store.conn.execute("SELECT payload FROM ai_outbox_events WHERE id=%s", (eid,))
                    row = cur.fetchone()
                    payload = row[0] if row else {}
                    try:
                        self.publisher(eid, payload or {})
                        self.store.mark_delivered(eid)
                    except Exception as exc:  # noqa: BLE001
                        # retry with backoff or DLQ
                        cur2 = self.store.conn.execute("SELECT attempts FROM ai_outbox_events WHERE id=%s", (eid,))
                        attempts = cur2.fetchone()[0]
                        if attempts >= self.max_attempts:
                            self.store.move_to_dead_letter(eid, str(exc))
                        else:
                            self.store.mark_failed(eid, str(exc))
                            # schedule retry via lease_until
                            backoff = min(60, (2 ** attempts)) + random.uniform(0, 1)
                            self.store.conn.execute(
                                "UPDATE ai_outbox_events SET status='pending', lease_until=NOW()+INTERVAL '%s seconds' WHERE id=%s",
                                (backoff, eid),
                            )
                            self.store.conn.commit()
            except Exception:
                pass
            await asyncio.sleep(self.interval)

    def stop(self) -> None:
        self._running = False
