from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum


class JobState(str, Enum):
    QUEUED = "queued"
    RESERVED = "reserved"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    CANCELLED = "cancelled"
    EXPIRED = "expired"


@dataclass
class Job:
    id: str
    organization_id: str
    feature: str
    state: JobState = JobState.QUEUED
    progress: float = 0.0
    result: object = None
    error: str | None = None
    model_version: str | None = None
