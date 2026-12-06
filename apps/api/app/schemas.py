from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ErrorDetail(BaseModel):
    code: str
    message: str
    request_id: str | None = None
    field_errors: dict[str, list[str]] | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetail


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    version: str
    database: str
    github: str
    timestamp: datetime


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: str | None
    avatar_url: str | None
    locale: str
    scopes: list[str] = Field(default_factory=list)


class RepositoryInput(BaseModel):
    url: str = Field(min_length=3, max_length=500)


class AutomationInput(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    trigger_type: Literal[
        "issue_opened",
        "pull_request_opened",
        "release_published",
        "weekly_report",
        "stale_issue_scan",
    ]
    trigger_config: dict[str, Any] = Field(default_factory=dict)
    conditions: list[dict[str, Any]] = Field(default_factory=list)
    actions: list[dict[str, Any]] = Field(default_factory=list)
    enabled: bool = False

    @field_validator("actions")
    @classmethod
    def validate_actions(cls, value: list[dict[str, Any]]) -> list[dict[str, Any]]:
        allowed = {"create_notification", "generate_report"}
        for action in value:
            action_type = action.get("type")
            if action_type not in allowed:
                raise ValueError(f"unsupported action: {action_type}")
        return value


class AutomationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    trigger_config: dict[str, Any] | None = None
    conditions: list[dict[str, Any]] | None = None
    actions: list[dict[str, Any]] | None = None
    enabled: bool | None = None


class WorkspaceInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=1000)


class WorkspaceMemberInput(BaseModel):
    user_id: str
    role: Literal["owner", "admin", "maintainer", "member", "viewer"]


class ReportInput(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    report_type: Literal[
        "repository_overview",
        "weekly_activity",
        "contributors",
        "issues",
        "pull_requests",
        "releases",
        "health",
    ]
    repository_full_name: str | None = None
    period_start: datetime | None = None
    period_end: datetime | None = None
    workspace_id: str | None = None
    is_shared: bool = False


class PluginInstallInput(BaseModel):
    plugin_key: str = Field(min_length=2, max_length=100)
    version: str = Field(min_length=1, max_length=30)


class SettingsInput(BaseModel):
    theme: Literal["light", "dark", "system"] | None = None
    locale: Literal["en", "ar"] | None = None
    default_date_range: Literal["7d", "30d", "90d", "365d"] | None = None
    notifications_enabled: bool | None = None
    ai_consent_required: bool | None = None
    preferences: dict[str, Any] | None = None


class IssueCreate(BaseModel):
    title: str = Field(min_length=3, max_length=256)
    body: str = Field(default="", max_length=65_536)
    labels: list[str] = Field(default_factory=list, max_length=20)
    assignees: list[str] = Field(default_factory=list, max_length=20)
    milestone: int | None = None


class IssueUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=256)
    body: str | None = Field(default=None, max_length=65_536)
    state: Literal["open", "closed"] | None = None
    labels: list[str] | None = Field(default=None, max_length=20)
    assignees: list[str] | None = Field(default=None, max_length=20)


class CommentCreate(BaseModel):
    body: str = Field(min_length=1, max_length=65_536)


class PullRequestReviewCreate(BaseModel):
    body: str = Field(default="", max_length=65_536)
    event: Literal["COMMENT", "APPROVE", "REQUEST_CHANGES"]


class AIRequest(BaseModel):
    action: Literal[
        "explain_structure",
        "summarize_issue",
        "summarize_pull_request",
        "draft_issue",
        "draft_pull_request",
        "readme_suggestions",
        "explain_ci",
        "changelog_draft",
        "explain_commit",
        "onboarding_suggestions",
    ]
    content: str = Field(min_length=1, max_length=50_000)
    repository_full_name: str | None = None
    is_private: bool = False
    consent_to_process: bool = False
