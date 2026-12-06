from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_csrf, workspace_role
from app.models import Automation, AutomationRun, User
from app.schemas import AutomationInput, AutomationUpdate
from app.serialization import serialize
from app.services.automations import execute_automation, validate_conditions

router = APIRouter(prefix="/automations", tags=["automations"])


def _owned(db: Session, automation_id: str, user: User) -> Automation:
    automation = db.get(Automation, automation_id)
    if not automation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "automation_not_found", "message": "Automation not found."},
        )
    if automation.user_id != user.id:
        role = (
            workspace_role(automation.workspace_id, user, db) if automation.workspace_id else None
        )
        if role not in {"owner", "admin", "maintainer"}:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "automation_not_found", "message": "Automation not found."},
            )
    return automation


@router.get("")
def list_automations(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    automations = db.scalars(
        select(Automation)
        .where(Automation.user_id == user.id)
        .order_by(Automation.updated_at.desc())
    ).all()
    return {"items": serialize(automations), "count": len(automations)}


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_csrf)])
def create_automation(
    payload: AutomationInput,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    try:
        validate_conditions(payload.conditions)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "invalid_condition", "message": str(exc)},
        ) from exc
    automation = Automation(
        user_id=user.id,
        name=payload.name,
        trigger_type=payload.trigger_type,
        trigger_config=payload.trigger_config,
        conditions=payload.conditions,
        actions=payload.actions,
        enabled=payload.enabled,
    )
    db.add(automation)
    db.commit()
    return {"automation": serialize(automation)}


@router.get("/{automation_id}")
def automation_details(
    automation_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    automation = _owned(db, automation_id, user)
    runs = db.scalars(
        select(AutomationRun)
        .where(AutomationRun.automation_id == automation.id)
        .order_by(AutomationRun.created_at.desc())
        .limit(25)
    ).all()
    return {"automation": serialize(automation), "runs": serialize(runs)}


@router.patch("/{automation_id}", dependencies=[Depends(require_csrf)])
def update_automation(
    automation_id: str,
    payload: AutomationUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    automation = _owned(db, automation_id, user)
    data = payload.model_dump(exclude_none=True)
    if "conditions" in data:
        try:
            validate_conditions(data["conditions"])
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={"code": "invalid_condition", "message": str(exc)},
            ) from exc
    if "actions" in data:
        allowed = {"create_notification", "generate_report"}
        if any(action.get("type") not in allowed for action in data["actions"]):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail={"code": "invalid_action", "message": "Unsupported automation action."},
            )
    for key, value in data.items():
        setattr(automation, key, value)
    db.commit()
    return {"automation": serialize(automation)}


@router.delete("/{automation_id}", dependencies=[Depends(require_csrf)])
def delete_automation(
    automation_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, str]:
    automation = _owned(db, automation_id, user)
    db.delete(automation)
    db.commit()
    return {"status": "deleted"}


@router.post("/{automation_id}/run", dependencies=[Depends(require_csrf)])
def run_automation(
    automation_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    automation = _owned(db, automation_id, user)
    if not automation.enabled:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "automation_disabled",
                "message": "Enable the automation before running it.",
            },
        )
    run = execute_automation(db, automation)
    return {"run": serialize(run)}
