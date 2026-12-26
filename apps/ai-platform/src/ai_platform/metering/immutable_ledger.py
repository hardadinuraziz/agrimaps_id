from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum


class EntryType(str, Enum):
    CHARGE = "charge"
    REVERSAL = "reversal"
    ADJUSTMENT = "adjustment"


@dataclass(frozen=True)
class LedgerEntry:
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    tenant_id: str = ""
    organization_id: str = ""
    entry_type: EntryType = EntryType.CHARGE
    amount_minor: int = 0  # integer minor units
    currency: str = "USD"
    reference: str = ""
    idempotency_key: str | None = None
    reversal_of: str | None = None
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))


class ImmutableLedger:
    def __init__(self) -> None:
        self._entries: list[LedgerEntry] = []
        self._seen_keys: set[str] = set()

    def post(self, entry: LedgerEntry) -> LedgerEntry:
        if entry.idempotency_key and entry.idempotency_key in self._seen_keys:
            # idempotent: return existing
            for e in self._entries:
                if e.idempotency_key == entry.idempotency_key:
                    return e
        if entry.idempotency_key:
            self._seen_keys.add(entry.idempotency_key)
        self._entries.append(entry)
        return entry

    def reverse(self, entry_id: str, reason: str) -> LedgerEntry | None:
        original = next((e for e in self._entries if e.id == entry_id), None)
        if original is None:
            return None
        rev = LedgerEntry(
            tenant_id=original.tenant_id,
            organization_id=original.organization_id,
            entry_type=EntryType.REVERSAL,
            amount_minor=-original.amount_minor,
            currency=original.currency,
            reference=f"reversal of {entry_id}: {reason}",
            reversal_of=entry_id,
        )
        self._entries.append(rev)
        return rev

    def balance(self, tenant_id: str) -> int:
        return sum(e.amount_minor for e in self._entries if e.tenant_id == tenant_id)

    def entries_for(self, tenant_id: str) -> list[LedgerEntry]:
        return [e for e in self._entries if e.tenant_id == tenant_id]
