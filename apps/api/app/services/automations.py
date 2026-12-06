from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sqlalchemy.orm import Session

from app.models import Automation, AutomationRun, Notification, Report


def execute_automation(
    db: Session,
    automation: Automation,
    input_data: dict[str, Any] | None = None,
) -> AutomationRun:
    run = AutomationRun(
        automation_id=automation.id,
        status="running",
        started_at=datetime.now(UTC),
        input_data=input_data or {},
        output_data={},
    )
    db.add(run)
    db.commit()
    try:
        outputs: list[dict[str, Any]] = []
        for action in automation.actions:
            action_type = action.get("type")
            if action_type == "create_notification":
                notification = Notification(
                    user_id=automation.user_id,
                    title=str(action.get("title") or automation.name),
                    body=str(action.get("body") or "A RepoPilot automation event was received."),
                    category=automation.trigger_type,
                    action_url=action.get("action_url"),
                )
                db.add(notification)
                outputs.append({"type": action_type, "notification_created": True})
            elif action_type == "generate_report":
                report = Report(
                    user_id=automation.user_id,
                    workspace_id=automation.workspace_id,
                    title=f"{automation.name} report",
                    report_type="weekly_activity",
                    repository_full_name=automation.trigger_config.get("repository_full_name"),
                    status="completed",
                    data={
                        "source": "automation",
                        "automation_id": automation.id,
                        "generated_at": datetime.now(UTC).isoformat(),
                        "event": input_data or {},
                    },
                )
                db.add(report)
                outputs.append({"type": action_type, "report_id": report.id})
        run.status = "completed"
        run.finished_at = datetime.now(UTC)
        run.output_data = {"outputs": outputs}
        db.commit()
        return run
    except Exception as exc:
        run.status = "failed"
        run.finished_at = datetime.now(UTC)
        run.error_message = str(exc)[:500]
        db.commit()
        return run


def validate_conditions(conditions: list[dict[str, Any]]) -> None:
    allowed_fields = {
        "labels_contains",
        "author_login",
        "repository_full_name",
        "title_contains",
        "draft",
        "minimum_comments",
    }
    for condition in conditions:
        field = condition.get("field")
        if field not in allowed_fields:
            raise ValueError(f"unsupported automation condition: {field}")
