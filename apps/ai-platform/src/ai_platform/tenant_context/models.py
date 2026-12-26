from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class TenantContext(BaseModel):
    model_config = ConfigDict(extra="forbid")

    organization_id: str
    authenticated_user_id: str
    subscription_id: str | None = None
    plan_id: str | None = None
    enabled_features: list[str] = Field(default_factory=list)
    policy_version: str = "1"
    request_id: str
    authorization_context: dict[str, Any] = Field(default_factory=dict)
    issued_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime | None = None

    def is_expired(self) -> bool:
        if self.expires_at is None:
            return False
        return datetime.now(timezone.utc) > self.expires_at

    def has_feature(self, feature: str) -> bool:
        return feature in self.enabled_features
