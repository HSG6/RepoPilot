from __future__ import annotations

import logging
import time
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse

from app.config import settings
from app import models  # noqa: F401
from app.database import Base, engine
from app.dependencies import enforce_production_secrets
from app.errors import install_error_handlers, install_middleware
from app.rate_limit import rate_limiter
from app.routers import (
    ai,
    auth,
    automations,
    dashboard,
    discovery,
    health,
    notifications,
    plugins,
    reports,
    repositories,
    workspaces,
)
from app.routers import (
    settings as settings_router,
)

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("repopilot")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    enforce_production_secrets()
    # Serverless deployments (e.g. Vercel) do not run the Docker entrypoint
    # migration step. For a fresh database this creates missing tables so the
    # app can boot; existing tables are left untouched.
    Base.metadata.create_all(bind=engine)
    logger.info("RepoPilot API started in %s environment", settings.app_env)
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description=(
        "RepoPilot REST API for repository intelligence and GitHub project workflows. "
        "RepoPilot is an independent open-source project and is not affiliated with GitHub."
    ),
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

install_middleware(app)
install_error_handlers(app)


def _rate_limit_identity(request: Request) -> str:
    peer = request.client.host if request.client else "unknown"
    if settings.trusted_proxy_hops <= 0:
        return peer
    forwarded = [
        item.strip()
        for item in request.headers.get("x-forwarded-for", "").split(",")
        if item.strip()
    ]
    chain = [*forwarded, peer]
    index = max(0, len(chain) - settings.trusted_proxy_hops - 1)
    return chain[index][:128]


@app.middleware("http")
async def api_rate_limit(request: Request, call_next):
    if request.url.path.startswith("/api/v1"):
        rate_limiter.limit = settings.rate_limit_per_minute
        try:
            rate_limiter.check(_rate_limit_identity(request))
        except HTTPException as exc:
            # Middleware runs outside FastAPI's exception handlers, so the
            # structured error envelope is produced here explicitly.
            detail = (
                exc.detail
                if isinstance(exc.detail, dict)
                else {"code": f"http_{exc.status_code}", "message": str(exc.detail)}
            )
            return JSONResponse(
                status_code=exc.status_code,
                content={"error": detail},
                headers=exc.headers,
            )
    return await call_next(request)


@app.middleware("http")
async def request_context(request: Request, call_next):
    request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
    started = time.monotonic()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("Unhandled middleware error", extra={"request_id": request_id})
        response = JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "internal_error",
                    "message": "An unexpected error occurred.",
                    "request_id": request_id,
                }
            },
        )
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path in {"/api/docs", "/api/redoc"}:
        response.headers["Content-Security-Policy"] = (
            "default-src 'self' https://cdn.jsdelivr.net; "
            "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
            "img-src 'self' data: https://fastapi.tiangolo.com; "
            "worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'"
        )
    else:
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
        )
    duration = (time.monotonic() - started) * 1000
    logger.info(
        "request_complete method=%s path=%s status=%s duration_ms=%.1f request_id=%s",
        request.method,
        request.url.path,
        response.status_code,
        duration,
        request_id,
    )
    return response


api_prefix = "/api/v1"
app.include_router(health.router, prefix=api_prefix)
app.include_router(auth.router, prefix=api_prefix)
app.include_router(dashboard.router, prefix=api_prefix)
app.include_router(repositories.router, prefix=api_prefix)
app.include_router(discovery.router, prefix=api_prefix)
app.include_router(reports.router, prefix=api_prefix)
app.include_router(automations.router, prefix=api_prefix)
app.include_router(workspaces.router, prefix=api_prefix)
app.include_router(settings_router.router, prefix=api_prefix)
app.include_router(plugins.router, prefix=api_prefix)
app.include_router(notifications.router, prefix=api_prefix)
app.include_router(ai.router, prefix=api_prefix)


@app.get("/", include_in_schema=False)
def root() -> dict[str, str]:
    return {
        "name": "RepoPilot API",
        "documentation": "/api/docs",
        "health": "/api/v1/health",
    }
