from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class ModelStatus(str, Enum):
    DRAFT = "draft"
    VALIDATING = "validating"
    APPROVED = "approved"
    DEPLOYED = "deployed"
    DISABLED = "disabled"
    RETIRED = "retired"


@dataclass
class ModelVersion:
    model_id: str
    version: str
    status: ModelStatus = ModelStatus.DRAFT
    task: str = ""
    metadata: dict[str, Any] = field(default_factory=dict)
    evaluation_report: dict[str, Any] = field(default_factory=dict)


class ModelRegistry:
    def __init__(self) -> None:
        self._models: dict[str, list[ModelVersion]] = {}

    def register(self, mv: ModelVersion) -> None:
        self._models.setdefault(mv.model_id, []).append(mv)

    def latest_deployed(self, model_id: str) -> ModelVersion | None:
        versions = [v for v in self._models.get(model_id, []) if v.status == ModelStatus.DEPLOYED]
        return versions[-1] if versions else None

    def get(self, model_id: str, version: str) -> ModelVersion | None:
        for v in self._models.get(model_id, []):
            if v.version == version:
                return v
        return None

    def transition(self, model_id: str, version: str, new_status: ModelStatus) -> bool:
        mv = self.get(model_id, version)
        if mv is None:
            return False
        # Require approval before deploy
        if new_status == ModelStatus.DEPLOYED and mv.status != ModelStatus.APPROVED:
            return False
        mv.status = new_status
        return True

    def rollback(self, model_id: str, to_version: str) -> bool:
        target = self.get(model_id, to_version)
        if target is None or target.status not in (ModelStatus.APPROVED, ModelStatus.DEPLOYED, ModelStatus.DISABLED):
            return False
        # disable current deployed
        current = self.latest_deployed(model_id)
        if current is not None and current.version != to_version:
            current.status = ModelStatus.DISABLED
        target.status = ModelStatus.DEPLOYED
        return True

    def list_versions(self, model_id: str) -> list[ModelVersion]:
        return list(self._models.get(model_id, []))

