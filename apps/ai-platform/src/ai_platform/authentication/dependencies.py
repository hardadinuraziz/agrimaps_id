from __future__ import annotations

from fastapi import Header, HTTPException

from ai_platform.authentication.service_identity import verify_internal_context
from ai_platform.core.errors import PlatformError
from ai_platform.tenant_context.models import TenantContext


def get_tenant_context(
    x_internal_context: str | None = Header(default=None),
    x_internal_signature: str | None = Header(default=None),
) -> TenantContext:
    if not x_internal_context or not x_internal_signature:
        raise HTTPException(status_code=401, detail="Missing internal context")
    try:
        return verify_internal_context(x_internal_context, x_internal_signature)
    except PlatformError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
