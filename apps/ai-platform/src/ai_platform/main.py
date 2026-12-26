import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from ai_platform.core.config import settings
from ai_platform.core.correlation import get_correlation_id, set_correlation_id
from ai_platform.core.errors import PlatformError
from ai_platform.core.logging import configure_logging

configure_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="AgriMap AI Platform",
    description="Multi-tenant Python AI platform (control/data plane).",
    version=settings.version,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/v1/openapi.json",
)

allowed_origins = [o.strip() for o in settings.allowed_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "X-Correlation-ID", "X-Internal-Context"],
)


@app.middleware("http")
async def correlation_middleware(request: Request, call_next):
    cid = request.headers.get("X-Correlation-ID") or get_correlation_id()
    set_correlation_id(cid)
    response = await call_next(request)
    response.headers["X-Correlation-ID"] = cid
    return response


@app.exception_handler(PlatformError)
async def platform_error_handler(request: Request, exc: PlatformError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"code": exc.code.value, "message": exc.message},
    )


@app.get("/health")
async def health():
    return {"status": "ok", "service": settings.service_name, "version": settings.version}


@app.get("/ready")
async def ready():
    return {"status": "ready", "service": settings.service_name}


from fastapi import APIRouter

v1 = APIRouter(prefix="/v1")


@v1.get("/ping")
async def ping():
    return {"pong": True, "version": "v1"}


@v1.get("/portal/features")
async def portal_features():
    return {"features": [], "note": "Populated from verified tenant context in production."}


app.include_router(v1)
from ai_platform.internal_ops import router as ops_router
from ai_platform.client_portal import router as portal_router
app.include_router(ops_router)
app.include_router(portal_router)
