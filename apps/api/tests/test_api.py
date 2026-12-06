from app.config import settings
from app.rate_limit import rate_limiter
from app.routers import auth as auth_router
from app.routers import repositories as repository_router
from app.security import CSRF_COOKIE, OAUTH_STATE_COOKIE, SESSION_COOKIE, read_session
from fastapi.testclient import TestClient


class FakeRepositoryClient:
    def repository(self, owner: str, repo: str) -> dict:
        return {
            "id": 42,
            "full_name": f"{owner}/{repo}",
            "name": repo,
            "owner": {"login": owner},
            "html_url": f"https://github.com/{owner}/{repo}",
            "private": False,
            "default_branch": "main",
            "stargazers_count": 3,
            "forks_count": 1,
        }

    def get(self, path: str, params: dict | None = None) -> list:
        return []


def test_health_endpoint_reports_database(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"] == "ok"


def test_auth_me_is_public_and_does_not_fabricate_account(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 200
    assert response.json() == {"authenticated": False, "user": None}


def test_public_repository_detail_uses_github_response(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(repository_router, "_client", lambda token: FakeRepositoryClient())
    response = client.get("/api/v1/repositories/HSG6/RepoPilot")
    assert response.status_code == 200
    payload = response.json()
    assert payload["repository"]["full_name"] == "HSG6/RepoPilot"
    assert payload["tracked"] is False


def test_csrf_is_required_for_workspace_creation(authenticated_client: TestClient) -> None:
    response = authenticated_client.post(
        "/api/v1/workspaces",
        json={"name": "Core Team"},
        headers={"X-CSRF-Token": "invalid"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "invalid_csrf"


def test_workspace_creation_enforces_server_side_membership(
    authenticated_client: TestClient,
) -> None:
    response = authenticated_client.post(
        "/api/v1/workspaces",
        json={"name": "Core Team", "description": "Shared maintenance"},
    )
    assert response.status_code == 201
    workspace = response.json()["workspace"]
    assert workspace["name"] == "Core Team"
    listing = authenticated_client.get("/api/v1/workspaces")
    assert listing.status_code == 200
    assert listing.json()["items"][0]["role"] == "owner"


def test_validation_errors_are_structured(client: TestClient) -> None:
    response = client.get("/api/v1/repositories")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "authentication_required"


def test_auth_csrf_token_is_bound_to_the_signed_session(authenticated_client: TestClient) -> None:
    response = authenticated_client.get("/api/v1/auth/csrf")
    assert response.status_code == 200
    token = response.json()["csrf_token"]
    assert token == authenticated_client.cookies.get(CSRF_COOKIE)
    session = read_session(authenticated_client.cookies.get(SESSION_COOKIE))
    assert session is not None
    assert session["csrf"] == token


def test_tampered_session_cookie_is_not_authenticated(client: TestClient) -> None:
    client.cookies.set(SESSION_COOKIE, "tampered.session.value")
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 200
    assert response.json() == {"authenticated": False, "user": None}


def test_github_login_sets_a_signed_http_only_state_cookie(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(
        auth_router,
        "authorization_url",
        lambda state: f"https://github.com/login/oauth/authorize?state={state}",
    )
    response = client.get("/api/v1/auth/github", follow_redirects=False)
    assert response.status_code == 307
    assert response.headers["location"].startswith("https://github.com/login/oauth/authorize")
    cookie_header = response.headers.get("set-cookie", "")
    assert f"{OAUTH_STATE_COOKIE}=" in cookie_header
    assert "HttpOnly" in cookie_header
    assert "SameSite=lax" in cookie_header


def test_github_callback_rejects_an_invalid_oauth_state(client: TestClient) -> None:
    response = client.get(
        "/api/v1/auth/github/callback?code=example-code&state=invalid-state",
        follow_redirects=False,
    )
    assert response.status_code == 303
    assert response.headers["location"].endswith("/login?error=invalid_oauth_state")


def test_api_rate_limit_returns_structured_429(client: TestClient, monkeypatch) -> None:
    monkeypatch.setattr(settings, "rate_limit_per_minute", 2)
    rate_limiter.requests.clear()
    try:
        assert client.get("/api/v1/health").status_code == 200
        assert client.get("/api/v1/health").status_code == 200
        response = client.get("/api/v1/health")
    finally:
        rate_limiter.requests.clear()
    assert response.status_code == 429
    assert response.json()["error"]["code"] == "rate_limit_exceeded"
    assert response.headers["Retry-After"]
