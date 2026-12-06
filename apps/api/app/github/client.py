from __future__ import annotations

import hashlib
import time
from dataclasses import dataclass
from threading import Lock
from typing import Any
from urllib.parse import quote

import httpx

from app.config import settings


class GitHubError(RuntimeError):
    def __init__(
        self, message: str, status_code: int | None = None, response: dict[str, Any] | None = None
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.response = response or {}


class GitHubNotFound(GitHubError):
    pass


class GitHubAuthenticationError(GitHubError):
    pass


class GitHubRateLimitError(GitHubError):
    def __init__(self, message: str, reset_at: int | None = None) -> None:
        super().__init__(message)
        self.reset_at = reset_at


@dataclass
class RateLimit:
    limit: int
    remaining: int
    reset_at: int

    @classmethod
    def from_headers(cls, headers: httpx.Headers) -> RateLimit:
        return cls(
            limit=int(headers.get("x-ratelimit-limit", "0")),
            remaining=int(headers.get("x-ratelimit-remaining", "0")),
            reset_at=int(headers.get("x-ratelimit-reset", "0")),
        )


class TTLCache:
    def __init__(self, ttl_seconds: int) -> None:
        self.ttl = ttl_seconds
        self.values: dict[str, tuple[float, Any]] = {}
        self.lock = Lock()

    def get(self, key: str) -> Any | None:
        with self.lock:
            item = self.values.get(key)
            if not item:
                return None
            expires_at, value = item
            if expires_at < time.monotonic():
                self.values.pop(key, None)
                return None
            return value

    def set(self, key: str, value: Any) -> None:
        with self.lock:
            if len(self.values) > 500:
                self.values = {
                    item_key: item
                    for item_key, item in self.values.items()
                    if item[0] >= time.monotonic()
                }
            self.values[key] = (time.monotonic() + self.ttl, value)

    def clear(self) -> None:
        with self.lock:
            self.values.clear()


cache = TTLCache(settings.cache_ttl_seconds)


class GitHubClient:
    def __init__(
        self,
        token: str | None = None,
        base_url: str | None = None,
        request_timeout: float = 20.0,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.token = token
        self.base_url = (base_url or settings.github_api_url).rstrip("/")
        self.timeout = request_timeout
        self.transport = transport

    def _headers(self) -> dict[str, str]:
        headers = {
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "RepoPilot/0.1 (+https://github.com/HSG6/RepoPilot)",
        }
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def request(
        self,
        method: str,
        path: str,
        params: dict[str, Any] | None = None,
        json: dict[str, Any] | None = None,
        use_cache: bool = True,
    ) -> Any:
        if path.startswith(("http://", "https://")):
            raise ValueError("absolute GitHub URLs are not allowed")
        url = f"{self.base_url}/{path.lstrip('/')}"
        token_fingerprint = (
            hashlib.sha256(self.token.encode()).hexdigest()[:16] if self.token else "public"
        )
        cache_key = f"{token_fingerprint}:{method}:{url}:{sorted((params or {}).items())}"
        if method == "GET" and use_cache:
            cached = cache.get(cache_key)
            if cached is not None:
                return cached

        last_error: GitHubError | None = None
        for attempt in range(3):
            try:
                with httpx.Client(
                    timeout=self.timeout,
                    follow_redirects=False,
                    transport=self.transport,
                ) as client:
                    response = client.request(
                        method, url, params=params, json=json, headers=self._headers()
                    )
            except httpx.TimeoutException as exc:
                last_error = GitHubError("GitHub request timed out.")
                if attempt == 2:
                    raise last_error from exc
                time.sleep(0.25 * (attempt + 1))
                continue
            except httpx.RequestError as exc:
                last_error = GitHubError("GitHub could not be reached.")
                if attempt == 2:
                    raise last_error from exc
                time.sleep(0.25 * (attempt + 1))
                continue

            if response.status_code == 401:
                raise GitHubAuthenticationError("GitHub authorization is invalid or expired.", 401)
            if response.status_code == 404:
                raise GitHubNotFound("The GitHub resource was not found or is not accessible.", 404)
            if response.status_code == 403 and response.headers.get("x-ratelimit-remaining") == "0":
                reset = int(response.headers.get("x-ratelimit-reset", "0"))
                raise GitHubRateLimitError("GitHub API rate limit exceeded.", reset)
            if response.status_code == 429 or response.status_code >= 500:
                last_error = GitHubError("GitHub is temporarily unavailable.", response.status_code)
                if attempt == 2:
                    raise last_error
                retry_after = response.headers.get("retry-after")
                time.sleep(float(retry_after) if retry_after else 0.5 * (attempt + 1))
                continue
            if response.status_code >= 400:
                try:
                    payload = response.json()
                except ValueError:
                    payload = {"message": response.text}
                raise GitHubError(
                    str(payload.get("message", "GitHub request failed.")),
                    response.status_code,
                    payload,
                )

            if response.status_code == 204:
                value: Any = None
            else:
                try:
                    value = response.json()
                except ValueError as exc:
                    raise GitHubError("GitHub returned an invalid JSON response.") from exc
            if method == "GET" and use_cache:
                cache.set(cache_key, value)
            return value

        raise last_error or GitHubError("GitHub request failed.")

    def get(self, path: str, params: dict[str, Any] | None = None, use_cache: bool = True) -> Any:
        return self.request("GET", path, params=params, use_cache=use_cache)

    def post(self, path: str, json: dict[str, Any] | None = None) -> Any:
        return self.request("POST", path, json=json)

    def patch(self, path: str, json: dict[str, Any] | None = None) -> Any:
        return self.request("PATCH", path, json=json)

    def delete(self, path: str) -> Any:
        return self.request("DELETE", path)

    def paginate(
        self,
        path: str,
        params: dict[str, Any] | None = None,
        max_items: int = 1000,
        max_pages: int = 20,
    ) -> list[Any]:
        items: list[Any] = []
        page = 1
        page_size = min(100, max_items)
        while page <= max_pages and len(items) < max_items:
            page_params = {
                **(params or {}),
                "per_page": page_size,
                "page": page,
            }
            result = self.get(path, params=page_params)
            if not isinstance(result, list):
                return [result]
            items.extend(result)
            if len(items) >= max_items or len(result) < page_size:
                break
            page += 1
        return items[:max_items]

    def search(
        self, query: str, resource: str = "repositories", per_page: int = 30, page: int = 1
    ) -> dict[str, Any]:
        safe_resource = (
            resource
            if resource in {"repositories", "issues", "commits", "code"}
            else "repositories"
        )
        result = self.get(
            f"/search/{safe_resource}",
            params={"q": query, "per_page": min(100, per_page), "page": page},
        )
        return result if isinstance(result, dict) else {"items": [], "total_count": 0}

    def repository(self, owner: str, repo: str) -> dict[str, Any]:
        result = self.get(f"/repos/{quote(owner)}/{quote(repo)}")
        return result if isinstance(result, dict) else {}

    def repositories_for_user(self) -> list[dict[str, Any]]:
        return self.paginate(
            "/user/repos",
            params={"affiliation": "owner,collaborator,organization_member", "sort": "updated"},
            max_items=1000,
            max_pages=10,
        )

    def issues(
        self, owner: str, repo: str, state: str = "open", per_page: int = 30, page: int = 1
    ) -> list[dict[str, Any]]:
        result = self.get(
            f"/repos/{quote(owner)}/{quote(repo)}/issues",
            params={
                "state": state,
                "per_page": min(100, per_page),
                "page": page,
                "sort": "updated",
            },
        )
        return result if isinstance(result, list) else []

    def pull_requests(
        self, owner: str, repo: str, state: str = "open", per_page: int = 30, page: int = 1
    ) -> list[dict[str, Any]]:
        result = self.get(
            f"/repos/{quote(owner)}/{quote(repo)}/pulls",
            params={
                "state": state,
                "per_page": min(100, per_page),
                "page": page,
                "sort": "updated",
            },
        )
        return result if isinstance(result, list) else []

    def commits(
        self, owner: str, repo: str, per_page: int = 30, page: int = 1
    ) -> list[dict[str, Any]]:
        result = self.get(
            f"/repos/{quote(owner)}/{quote(repo)}/commits",
            params={"per_page": min(100, per_page), "page": page},
        )
        return result if isinstance(result, list) else []

    def contributors(self, owner: str, repo: str) -> list[dict[str, Any]]:
        result = self.get(
            f"/repos/{quote(owner)}/{quote(repo)}/contributors",
            params={"per_page": 100, "anon": "false"},
        )
        return result if isinstance(result, list) else []

    def releases(
        self, owner: str, repo: str, per_page: int = 30, page: int = 1
    ) -> list[dict[str, Any]]:
        result = self.get(
            f"/repos/{quote(owner)}/{quote(repo)}/releases",
            params={"per_page": min(100, per_page), "page": page},
        )
        return result if isinstance(result, list) else []

    def content(self, owner: str, repo: str, path: str, ref: str | None = None) -> Any:
        params = {"ref": ref} if ref else None
        return self.get(
            f"/repos/{quote(owner)}/{quote(repo)}/contents/{quote(path, safe='/')}", params=params
        )

    def path_exists(self, owner: str, repo: str, path: str, ref: str | None = None) -> bool:
        try:
            self.content(owner, repo, path, ref)
            return True
        except GitHubNotFound:
            return False

    def rate_limit(self) -> dict[str, Any]:
        result = self.get("/rate_limit", use_cache=False)
        return result if isinstance(result, dict) else {}
