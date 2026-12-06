from __future__ import annotations

import json
from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, get_github_token, require_csrf, workspace_role
from app.github.client import GitHubClient
from app.models import Report, User
from app.schemas import ReportInput
from app.serialization import serialize
from app.services.reports import generate_report_data, report_to_csv, report_to_pdf

router = APIRouter(prefix="/reports", tags=["reports"])


def _get_report(db: Session, report_id: str, user: User) -> Report:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "report_not_found", "message": "Report not found."},
        )
    if report.user_id != user.id:
        role = workspace_role(report.workspace_id, user, db) if report.workspace_id else None
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "report_not_found", "message": "Report not found."},
            )
    return report


@router.get("")
def list_reports(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    reports = db.scalars(
        select(Report)
        .where((Report.user_id == user.id) | (Report.workspace_id.is_not(None)))
        .order_by(Report.created_at.desc())
        .limit(100)
    ).all()
    allowed = []
    for report in reports:
        if report.user_id == user.id or (
            report.workspace_id and workspace_role(report.workspace_id, user, db)
        ):
            allowed.append(report)
    return {"items": serialize(allowed), "count": len(allowed)}


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_csrf)])
def create_report(
    payload: ReportInput,
    user: User = Depends(get_current_user),
    token: str = Depends(get_github_token),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    if payload.workspace_id and not workspace_role(payload.workspace_id, user, db):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "workspace_not_found", "message": "Workspace not found."},
        )
    if not payload.repository_full_name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "repository_required", "message": "repository_full_name is required."},
        )
    try:
        data = generate_report_data(
            GitHubClient(token=token),
            payload.report_type,
            payload.repository_full_name,
            payload.period_start,
            payload.period_end,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "invalid_repository", "message": str(exc)},
        ) from exc
    report = Report(
        user_id=user.id,
        workspace_id=payload.workspace_id,
        title=payload.title,
        report_type=payload.report_type,
        repository_full_name=payload.repository_full_name,
        period_start=payload.period_start,
        period_end=payload.period_end,
        data=data,
        is_shared=payload.is_shared,
    )
    db.add(report)
    db.commit()
    return {"report": serialize(report)}


@router.get("/{report_id}")
def report_details(
    report_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    report = _get_report(db, report_id, user)
    return {"report": serialize(report)}


@router.get("/{report_id}/export")
def export_report(
    report_id: str,
    format: str = Query(default="json", pattern="^(json|csv|pdf)$"),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    report = _get_report(db, report_id, user)
    payload = {
        "title": report.title,
        "report_type": report.report_type,
        "repository": report.repository_full_name,
        "generated_at": report.created_at.isoformat()
        if report.created_at
        else datetime.now(UTC).isoformat(),
        **report.data,
    }
    if format == "csv":
        content = report_to_csv(payload)
        media_type = "text/csv"
        extension = "csv"
    elif format == "pdf":
        content = report_to_pdf(payload)
        media_type = "application/pdf"
        extension = "pdf"
    else:
        content = json.dumps(payload, ensure_ascii=False, indent=2, default=str).encode()
        media_type = "application/json"
        extension = "json"
    filename = f"repopilot-{report.id}.{extension}"
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
