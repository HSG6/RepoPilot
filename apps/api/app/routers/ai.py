from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status

from app.dependencies import get_current_user, require_csrf
from app.schemas import AIRequest
from app.services.ai import AIProvider, AIProviderError

router = APIRouter(prefix="/ai", tags=["AI assistant"])


@router.post("/assist", dependencies=[Depends(require_csrf)])
def assist(payload: AIRequest, user: Any = Depends(get_current_user)) -> dict[str, Any]:
    if payload.is_private and not payload.consent_to_process:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "ai_consent_required",
                "message": "Explicit consent is required before private repository content is sent to an AI provider.",
            },
        )
    try:
        result = AIProvider().generate(payload.action, payload.content)
    except AIProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "ai_provider_unavailable", "message": str(exc)},
        ) from exc
    result["consent_to_process"] = payload.consent_to_process
    result["user_id"] = user.id
    return result
