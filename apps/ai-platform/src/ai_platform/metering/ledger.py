from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class UsageEvent:
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    organization_id: str = ""
    feature: str = ""
    unit: str = "request"
    quantity: float = 1.0
    idempotency_key: str | None = None
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "recorded"


class UsageLedger:
    def __init__(self) -> None:
        self._events: list[UsageEvent] = []
        self._seen_keys: set[str] = set()

    def record(self, event: UsageEvent) -> UsageEvent:
        if event.idempotency_key and event.idempotency_key in self._seen_keys:
            return event  # idempotent no-op
        if event.idempotency_key:
            self._seen_keys.add(event.idempotency_key)
        self._events.append(event)
        return event

    def total(self, organization_id: str, feature: str) -> float:
        return sum(e.quantity for e in self._events if e.organization_id == organization_id and e.feature == feature)
