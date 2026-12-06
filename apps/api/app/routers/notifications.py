from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_csrf
from app.models import Notification, User
from app.serialization import serialize

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("")
def list_notifications(
    unread_only: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    query = select(Notification).where(Notification.user_id == user.id)
    if unread_only:
        query = query.where(Notification.is_read.is_(False))
    items = db.scalars(query.order_by(Notification.created_at.desc()).limit(100)).all()
    return {"items": serialize(items), "count": len(items)}


@router.post("/{notification_id}/read", dependencies=[Depends(require_csrf)])
def mark_read(
    notification_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    notification = db.get(Notification, notification_id)
    if notification and notification.user_id == user.id:
        notification.is_read = True
        db.commit()
    return {"is_read": True}
