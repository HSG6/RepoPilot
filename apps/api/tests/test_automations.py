from app.models import Notification, User
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session


def test_automation_rejects_untrusted_action(authenticated_client: TestClient) -> None:
    response = authenticated_client.post(
        "/api/v1/automations",
        json={
            "name": "Unsafe workflow",
            "trigger_type": "issue_opened",
            "actions": [{"type": "run_python", "code": "print('unsafe')"}],
        },
    )
    assert response.status_code == 422


def test_enabled_automation_creates_safe_notification(
    authenticated_client: TestClient, db: Session, user: User
) -> None:
    created = authenticated_client.post(
        "/api/v1/automations",
        json={
            "name": "New issue alert",
            "trigger_type": "issue_opened",
            "trigger_config": {"repository_full_name": "owner/repo"},
            "conditions": [],
            "actions": [{"type": "create_notification", "title": "New issue"}],
            "enabled": True,
        },
    )
    assert created.status_code == 201
    automation_id = created.json()["automation"]["id"]
    run = authenticated_client.post(f"/api/v1/automations/{automation_id}/run")
    assert run.status_code == 200
    assert run.json()["run"]["status"] == "completed"
    notification = db.scalar(select(Notification).where(Notification.user_id == user.id))
    assert notification is not None
    assert notification.title == "New issue"


def test_disabled_automation_cannot_run(authenticated_client: TestClient) -> None:
    created = authenticated_client.post(
        "/api/v1/automations",
        json={
            "name": "Disabled alert",
            "trigger_type": "issue_opened",
            "actions": [{"type": "create_notification"}],
            "enabled": False,
        },
    )
    automation_id = created.json()["automation"]["id"]
    response = authenticated_client.post(f"/api/v1/automations/{automation_id}/run")
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "automation_disabled"
