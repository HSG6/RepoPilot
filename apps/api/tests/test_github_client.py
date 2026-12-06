import httpx
import pytest
from app.github.client import GitHubClient, GitHubNotFound, GitHubRateLimitError


def test_client_paginates_until_short_page() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        page = int(request.url.params.get("page", "1"))
        if page == 1:
            return httpx.Response(200, json=[{"id": index} for index in range(100)])
        return httpx.Response(200, json=[{"id": 100}])

    client = GitHubClient(
        base_url="https://api.example.test", transport=httpx.MockTransport(handler)
    )
    items = client.paginate("/items", max_items=150, max_pages=5)
    assert len(items) == 101
    assert items[-1]["id"] == 100


def test_client_maps_not_found() -> None:
    transport = httpx.MockTransport(
        lambda request: httpx.Response(404, json={"message": "Not Found"})
    )
    client = GitHubClient(base_url="https://api.example.test", transport=transport)
    try:
        client.get("/missing")
    except GitHubNotFound as exc:
        assert exc.status_code == 404
    else:
        raise AssertionError("Expected GitHubNotFound")


def test_client_maps_rate_limit() -> None:
    transport = httpx.MockTransport(
        lambda request: httpx.Response(
            403,
            headers={"x-ratelimit-remaining": "0", "x-ratelimit-reset": "123"},
            json={"message": "rate limit"},
        )
    )
    client = GitHubClient(base_url="https://api.example.test", transport=transport)
    try:
        client.get("/limited", use_cache=False)
    except GitHubRateLimitError as exc:
        assert exc.reset_at == 123
    else:
        raise AssertionError("Expected GitHubRateLimitError")


def test_search_uses_official_search_path() -> None:
    seen: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request.url.path)
        return httpx.Response(
            200, json={"total_count": 1, "incomplete_results": False, "items": [{"id": 1}]}
        )

    client = GitHubClient(
        base_url="https://api.example.test", transport=httpx.MockTransport(handler)
    )
    result = client.search("is:public topic:python", "repositories")
    assert result["total_count"] == 1
    assert seen == ["/search/repositories"]


@pytest.mark.parametrize(
    "url",
    [
        "https://evil.example/repos/owner/repo",
        "http://api.github.com/repos/owner/repo",
    ],
)
def test_client_rejects_absolute_upstream_urls(url: str) -> None:
    client = GitHubClient(base_url="https://api.example.test")
    with pytest.raises(ValueError, match="absolute"):
        client.get(url)
