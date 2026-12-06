from __future__ import annotations

from typing import Any
from urllib.parse import urlencode

import httpx

from app.config import settings


class OAuthConfigurationError(RuntimeError):
    pass


def authorization_url(state: str) -> str:
    if not settings.github_client_id:
        raise OAuthConfigurationError("GitHub OAuth is not configured on this server.")
    params = {
        "client_id": settings.github_client_id,
        "redirect_uri": settings.github_redirect_uri,
        "scope": settings.github_oauth_scopes,
        "state": state,
        "allow_signup": "true",
    }
    return f"https://github.com/login/oauth/authorize?{urlencode(params)}"


def exchange_code(code: str) -> dict[str, Any]:
    if not settings.github_client_id or not settings.github_client_secret:
        raise OAuthConfigurationError("GitHub OAuth is not configured on this server.")
    try:
        with httpx.Client(timeout=20.0, follow_redirects=False) as client:
            response = client.post(
                "https://github.com/login/oauth/access_token",
                headers={"Accept": "application/json"},
                data={
                    "client_id": settings.github_client_id,
                    "client_secret": settings.github_client_secret,
                    "code": code,
                    "redirect_uri": settings.github_redirect_uri,
                },
            )
        payload = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise RuntimeError("Could not complete GitHub sign-in.") from exc
    if response.status_code >= 400 or not payload.get("access_token"):
        raise RuntimeError(str(payload.get("error_description") or "GitHub sign-in was rejected."))
    return payload


def revoke_token(token: str) -> None:
    try:
        with httpx.Client(timeout=10.0, follow_redirects=False) as client:
            client.request(
                "DELETE",
                settings.github_api_url.rstrip("/") + "/applications/{client_id}/token",
                headers={
                    "Accept": "application/vnd.github+json",
                    "Authorization": f"Basic {settings.github_client_id}:{settings.github_client_secret}",
                },
                json={"access_token": token},
            )
    except httpx.HTTPError:
        return
