from __future__ import annotations

import re
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import (
    get_current_user,
    require_csrf,
    require_workspace_admin,
    require_workspace_role,
)
from app.models import User, Workspace, WorkspaceMember
from app.schemas import WorkspaceInput, WorkspaceMemberInput
from app.serialization import serialize

router = APIRouter(prefix="/workspaces", tags=["workspaces"])


def _slug(name: str) -> str:
    value = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return value[:70] or "workspace"


@router.get("")
def list_workspaces(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    memberships = db.scalars(
        select(WorkspaceMember).where(WorkspaceMember.user_id == user.id)
    ).all()
    workspaces = [db.get(Workspace, membership.workspace_id) for membership in memberships]
    items = [
        {"workspace": serialize(workspace), "role": membership.role}
        for membership, workspace in zip(memberships, workspaces, strict=False)
        if workspace
    ]
    return {"items": items, "count": len(items)}


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_csrf)])
def create_workspace(
    payload: WorkspaceInput,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    base = _slug(payload.name)
    slug = base
    counter = 2
    while db.scalar(select(Workspace).where(Workspace.slug == slug)):
        slug = f"{base}-{counter}"
        counter += 1
    workspace = Workspace(
        name=payload.name,
        slug=slug,
        owner_id=user.id,
        description=payload.description,
    )
    db.add(workspace)
    db.flush()
    db.add(WorkspaceMember(workspace_id=workspace.id, user_id=user.id, role="owner"))
    db.commit()
    return {"workspace": serialize(workspace)}


@router.get("/{workspace_id}")
def workspace_details(
    workspace_id: str,
    workspace: Workspace = Depends(require_workspace_role),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    members = db.scalars(
        select(WorkspaceMember).where(WorkspaceMember.workspace_id == workspace.id)
    ).all()
    return {
        "workspace": serialize(workspace),
        "members": [
            {
                "membership": serialize(membership),
                "user": serialize(db.get(User, membership.user_id)),
            }
            for membership in members
        ],
    }


@router.post(
    "/{workspace_id}/members",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def add_member(
    workspace_id: str,
    payload: WorkspaceMemberInput,
    user: User = Depends(get_current_user),
    workspace: Workspace = Depends(require_workspace_admin),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    target = db.get(User, payload.user_id)
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "user_not_found", "message": "User not found."},
        )
    existing = db.scalar(
        select(WorkspaceMember).where(
            WorkspaceMember.workspace_id == workspace.id,
            WorkspaceMember.user_id == payload.user_id,
        )
    )
    if existing:
        existing.role = payload.role
    else:
        db.add(
            WorkspaceMember(
                workspace_id=workspace.id,
                user_id=payload.user_id,
                role=payload.role,
                invited_by_id=user.id,
            )
        )
    db.commit()
    return {"status": "member_added", "role": payload.role}
