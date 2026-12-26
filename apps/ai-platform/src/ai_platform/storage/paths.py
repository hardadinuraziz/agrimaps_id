from __future__ import annotations

from pathlib import PurePosixPath


def tenant_path(organization_id: str, *parts: str) -> str:
    return str(PurePosixPath("tenants", organization_id, *parts))
