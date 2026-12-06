from collections.abc import Callable

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import OAuthAccount, User, Workspace, WorkspaceMember
from app.security import CSRF_COOKIE, SESSION_COOKIE, decrypt_token, read_session, verify_csrf


def get_optional_user(request: Request, db: Session = Depends(get_db)) -> User | None:
    payload = read_session(request.cookies.get(SESSION_COOKIE))
    if not payload:
        return None
    user = db.scalar(
        select(User).where(User.id == payload.get("user_id"), User.is_active.is_(True))
    )
    return user


def get_current_user(user: User | None = Depends(get_optional_user)) -> User:
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "authentication_required", "message": "Sign in to continue."},
        )
    return user


def require_csrf(request: Request) -> None:
    cookie_token = request.cookies.get(CSRF_COOKIE)
    header_token = request.headers.get("X-CSRF-Token")
    if not verify_csrf(cookie_token, header_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "invalid_csrf", "message": "The CSRF token is missing or invalid."},
        )

    # Bind the double-submit token to the signed session as well. This prevents
    # a caller from replacing the readable cookie with a value it controls.
    payload = read_session(request.cookies.get(SESSION_COOKIE))
    session_token = payload.get("csrf") if payload else None
    if not isinstance(session_token, str) or not verify_csrf(session_token, cookie_token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "invalid_csrf", "message": "The CSRF token is missing or invalid."},
        )


def get_github_token(
    user: User | None = Depends(get_optional_user), db: Session = Depends(get_db)
) -> str | None:
    if user is None:
        return None
    account = db.scalar(select(OAuthAccount).where(OAuthAccount.user_id == user.id))
    if not account or not account.encrypted_access_token:
        return None
    try:
        return decrypt_token(account.encrypted_access_token)
    except ValueError:
        return None


def require_github_token(token: str | None = Depends(get_github_token)) -> str:
    if not token:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "github_authorization_required",
                "message": "Reconnect GitHub to grant repository access.",
            },
        )
    return token


def workspace_role(workspace_id: str, user: User, db: Session) -> str | None:
    membership = db.scalar(
        select(WorkspaceMember).where(
            WorkspaceMember.workspace_id == workspace_id,
            WorkspaceMember.user_id == user.id,
        )
    )
    return membership.role if membership else None


def require_workspace_role(
    workspace_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    allowed: tuple[str, ...] = ("owner", "admin", "maintainer", "member", "viewer"),
) -> Workspace:
    workspace = db.get(Workspace, workspace_id)
    role = workspace_role(workspace_id, user, db)
    if not workspace or not role or role not in allowed:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "workspace_not_found", "message": "Workspace not found."},
        )
    return workspace


def require_workspace_admin(
    workspace_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workspace:
    return require_workspace_role(workspace_id, user, db, ("owner", "admin"))


def optional_workspace_checker(
    workspace_id: str | None,
    user: User,
    db: Session,
) -> Callable[[], None] | None:
    if not workspace_id:
        return None
    role = workspace_role(workspace_id, user, db)
    if role is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "workspace_not_found", "message": "Workspace not found."},
        )
    return lambda: None


def enforce_production_secrets() -> None:
    if not settings.is_production:
        return
    weak = {
        "development-only-change-this-secret-123456789",
        "development-only-token-key-change-me",
        "replace-with-at-least-32-random-characters",
        "replace-with-a-fernet-key",
        "change-me",
    }
    if (
        len(settings.session_secret) < 32
        or len(settings.token_encryption_key) < 32
        or settings.session_secret.lower() in weak
        or settings.token_encryption_key.lower() in weak
    ):
        raise RuntimeError("Production secrets must be unique values of at least 32 characters")
