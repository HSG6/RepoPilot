from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_csrf
from app.models import User, UserSettings
from app.schemas import SettingsInput
from app.serialization import serialize

router = APIRouter(prefix="/settings", tags=["settings"])


def _settings_for(db: Session, user: User) -> UserSettings:
    settings = db.scalar(select(UserSettings).where(UserSettings.user_id == user.id))
    if not settings:
        settings = UserSettings(user_id=user.id)
        db.add(settings)
        db.commit()
    return settings


@router.get("")
def get_user_settings(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    return {"settings": serialize(_settings_for(db, user))}


@router.patch("", dependencies=[Depends(require_csrf)])
def update_user_settings(
    payload: SettingsInput,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    settings = _settings_for(db, user)
    for key, value in payload.model_dump(exclude_none=True).items():
        setattr(settings, key, value)
    db.commit()
    return {"settings": serialize(settings)}
