from __future__ import annotations

from contextlib import suppress
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user, get_optional_user, require_csrf
from app.github.client import GitHubClient
from app.models import OAuthAccount, User, UserSettings
from app.security import (
    CSRF_COOKIE,
    OAUTH_STATE_COOKIE,
    SESSION_COOKIE,
    create_csrf_token,
    create_oauth_state,
    create_session,
    encrypt_token,
    read_session,
    verify_oauth_state,
)
from app.services.oauth import (
    OAuthConfigurationError,
    authorization_url,
    exchange_code,
    revoke_token,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


def _cookie_options(max_age: int) -> dict:
    return {
        "httponly": True,
        "secure": settings.secure_cookies,
        "samesite": "lax",
        "max_age": max_age,
        "path": "/",
    }


def _user_response(
    user: User, account: OAuthAccount | None = None, request: Request | None = None
) -> dict:
    payload = read_session(request.cookies.get(SESSION_COOKIE)) if request else None
    cookie_csrf = request.cookies.get(CSRF_COOKIE) if request else None
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "avatar_url": user.avatar_url,
        "locale": user.locale,
        "scopes": (account.token_scopes or "").split() if account and account.token_scopes else [],
        "csrf_token": cookie_csrf or (payload.get("csrf") if payload else None),
    }


@router.get("/github")
def github_login() -> RedirectResponse:
    state = create_oauth_state()
    try:
        url = authorization_url(state)
    except OAuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"code": "github_not_configured", "message": str(exc)},
        ) from exc
    redirect = RedirectResponse(url, status_code=status.HTTP_307_TEMPORARY_REDIRECT)
    redirect.set_cookie(
        OAUTH_STATE_COOKIE,
        state,
        httponly=True,
        secure=settings.secure_cookies,
        samesite="lax",
        max_age=600,
        path="/",
    )
    return redirect


@router.get("/github/callback")
def github_callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: Session = Depends(get_db),
) -> RedirectResponse:
    frontend = settings.frontend_url.rstrip("/")
    if error:
        return RedirectResponse(
            f"{frontend}/login?error={error}", status_code=status.HTTP_303_SEE_OTHER
        )
    state_cookie = request.cookies.get(OAUTH_STATE_COOKIE)
    if (
        not code
        or not state
        or not state_cookie
        or not verify_oauth_state(state)
        or state != state_cookie
    ):
        return RedirectResponse(
            f"{frontend}/login?error=invalid_oauth_state", status_code=status.HTTP_303_SEE_OTHER
        )
    try:
        token_payload = exchange_code(code)
        token = token_payload["access_token"]
        client = GitHubClient(token=token)
        profile = client.get("/user")
        email = profile.get("email")
        if not email:
            emails = client.get("/user/emails")
            if isinstance(emails, list):
                verified = next(
                    (item for item in emails if item.get("primary") and item.get("verified")), None
                )
                email = (verified or (emails[0] if emails else {})).get("email")
    except (OAuthConfigurationError, RuntimeError, KeyError):
        return RedirectResponse(
            f"{frontend}/login?error=github_sign_in_failed", status_code=status.HTTP_303_SEE_OTHER
        )

    provider_user_id = str(profile.get("id", "")).strip()
    if not provider_user_id:
        return RedirectResponse(
            f"{frontend}/login?error=github_sign_in_failed", status_code=status.HTTP_303_SEE_OTHER
        )
    account = db.scalar(
        select(OAuthAccount).where(
            OAuthAccount.provider == "github", OAuthAccount.provider_user_id == provider_user_id
        )
    )
    if account:
        user = db.get(User, account.user_id)
        if not user:
            user = User(name=str(profile.get("name") or profile.get("login") or "GitHub user"))
            db.add(user)
        account.encrypted_access_token = encrypt_token(token)
        account.token_scopes = token_payload.get("scope", "")
    else:
        user = User(
            name=str(profile.get("name") or profile.get("login") or "GitHub user"),
            email=email,
            avatar_url=profile.get("avatar_url"),
            last_login_at=datetime.now(UTC),
        )
        db.add(user)
        db.flush()
        account = OAuthAccount(
            user_id=user.id,
            provider="github",
            provider_user_id=provider_user_id,
            encrypted_access_token=encrypt_token(token),
            token_scopes=token_payload.get("scope", ""),
        )
        db.add(account)
    user.email = email
    user.avatar_url = profile.get("avatar_url")
    user.last_login_at = datetime.now(UTC)
    db.flush()
    if not user.settings:
        db.add(UserSettings(user_id=user.id, locale=user.locale))
    db.commit()

    csrf = create_csrf_token()
    redirect = RedirectResponse(f"{frontend}/dashboard", status_code=status.HTTP_303_SEE_OTHER)
    redirect.set_cookie(
        SESSION_COOKIE,
        create_session(user.id, csrf_token=csrf),
        **_cookie_options(60 * 60 * 24 * 14),
    )
    redirect.set_cookie(
        CSRF_COOKIE,
        csrf,
        httponly=False,
        secure=settings.secure_cookies,
        samesite="lax",
        max_age=60 * 60 * 24 * 14,
        path="/",
    )
    redirect.delete_cookie(OAUTH_STATE_COOKIE, path="/")
    return redirect


@router.post("/logout", dependencies=[Depends(require_csrf)])
def logout(
    request: Request,
    response: Response,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    account = db.scalar(select(OAuthAccount).where(OAuthAccount.user_id == user.id))
    if account and account.encrypted_access_token:
        from app.security import decrypt_token

        with suppress(ValueError):
            revoke_token(decrypt_token(account.encrypted_access_token))
        account.encrypted_access_token = None
        account.token_scopes = None
        db.commit()
    response.delete_cookie(SESSION_COOKIE, path="/")
    response.delete_cookie(CSRF_COOKIE, path="/")
    return {"status": "signed_out"}


@router.get("/me")
def me(
    request: Request,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> dict:
    if not user:
        return {"authenticated": False, "user": None}
    account = db.scalar(select(OAuthAccount).where(OAuthAccount.user_id == user.id))
    return {"authenticated": True, "user": _user_response(user, account, request)}


@router.get("/csrf")
def csrf(request: Request, response: Response, user: User = Depends(get_current_user)) -> dict:
    payload = read_session(request.cookies.get(SESSION_COOKIE))
    token = request.cookies.get(CSRF_COOKIE) or (payload or {}).get("csrf") or create_csrf_token()
    if request.cookies.get(CSRF_COOKIE) != token:
        response.set_cookie(
            CSRF_COOKIE,
            token,
            httponly=False,
            secure=settings.secure_cookies,
            samesite="lax",
            max_age=60 * 60 * 24 * 14,
            path="/",
        )
    return {"csrf_token": token}
