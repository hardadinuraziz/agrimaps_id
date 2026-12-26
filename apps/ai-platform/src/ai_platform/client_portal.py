from __future__ import annotations

from fastapi import APIRouter

router = APIRouter(prefix="/portal", tags=["portal"])


@router.get("/usage")
async def usage():
    return {"usage": {}, "note": "Populated from verified tenant context in production."}


@router.get("/jobs")
async def jobs():
    return {"jobs": [], "note": "Populated from verified tenant context in production."}
