from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter
from sqlalchemy import text

from app.database import engine
from app.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    database_status = "ok"
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        database_status = "unavailable"
    status: Literal["ok", "degraded"] = "ok" if database_status == "ok" else "degraded"
    return HealthResponse(
        status=status,
        version="0.1.0",
        database=database_status,
        github="configured"
        if __import__("app.config", fromlist=["settings"]).settings.github_client_id
        else "not_configured",
        timestamp=datetime.now(UTC),
    )
