from __future__ import annotations

import hashlib
import hmac
import json
import time
from typing import Any

from ai_platform.core.config import settings
from ai_platform.core.errors import ErrorCode, PlatformError
from ai_platform.tenant_context.models import TenantContext


def _sign(payload: str, secret: str) -> str:
    return hmac.new(secret.encode(), payload.encode(), hashlib.sha256).hexdigest()


def verify_internal_context(raw_context: str, signature: str) -> TenantContext:
    secret = settings.internal_service_secret
    expected = _sign(raw_context, secret)
    if not hmac.compare_digest(expected, signature):
        raise PlatformError(ErrorCode.UNAUTHORIZED, "Invalid internal service signature", 401)

    try:
        data = json.loads(raw_context)
    except json.JSONDecodeError as exc:
        raise PlatformError(ErrorCode.VALIDATION_ERROR, "Malformed internal context", 400) from exc

    try:
        ctx = TenantContext.model_validate(data)
    except Exception as exc:
        raise PlatformError(ErrorCode.VALIDATION_ERROR, f"Invalid tenant context: {exc}", 400) from exc

    if ctx.is_expired():
        raise PlatformError(ErrorCode.UNAUTHORIZED, "Expired internal context", 401)

    return ctx


def build_internal_context(ctx: TenantContext) -> tuple[str, str]:
    raw = ctx.model_dump_json()
    sig = _sign(raw, settings.internal_service_secret)
    return raw, sig
