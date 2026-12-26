from __future__ import annotations

from fastapi import APIRouter

from ai_platform.observability.metrics import MetricsRegistry

metrics = MetricsRegistry()

router = APIRouter(prefix="/ops", tags=["ops"])


@router.get("/health")
async def ops_health():
    return {"status": "ok", "metrics": metrics.snapshot()}


from ai_platform.registry.models import ModelRegistry, ModelStatus

registry = ModelRegistry()


@router.get("/models")
async def list_models():
    return {"models": []}


@router.post("/models/register")
async def register_model(payload: dict):
    from ai_platform.registry.models import ModelVersion

    mv = ModelVersion(model_id=payload.get("model_id"), version=payload.get("version", "1.0"), task=payload.get("task", ""))
    registry.register(mv)
    return {"registered": True, "model_id": mv.model_id, "version": mv.version}
