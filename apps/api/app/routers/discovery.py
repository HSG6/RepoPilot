from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, Query

from app.dependencies import get_github_token
from app.github.client import GitHubClient

router = APIRouter(prefix="/discovery", tags=["discovery"])


@router.get("/repositories")
def discover_repositories(
    q: str | None = None,
    topic: str | None = None,
    language: str | None = None,
    sort: str = Query(default="updated", pattern="^(stars|forks|help-wanted-issues|updated)$"),
    per_page: int = Query(default=30, ge=1, le=100),
    page: int = Query(default=1, ge=1),
    token: str | None = Depends(get_github_token),
) -> dict[str, Any]:
    terms = [q.strip() if q else ""]
    if topic:
        terms.append(f"topic:{topic.strip()}")
    if language:
        terms.append(f"language:{language.strip()}")
    if sort == "stars":
        terms.append("sort:stars")
    elif sort == "forks":
        terms.append("sort:forks")
    elif sort == "help-wanted-issues":
        terms.append("archived:false")
    else:
        terms.append("sort:updated")
    terms.append("is:public")
    query = " ".join(term for term in terms if term)
    client = GitHubClient(token=token)
    result = client.search(query, "repositories", per_page, page)
    return {
        "items": result.get("items", []),
        "total_count": result.get("total_count", 0),
        "incomplete_results": result.get("incomplete_results", False),
        "query": query,
        "page": page,
        "data_source": "GitHub Search API",
        "limit_disclosure": "GitHub Search exposes at most 1,000 matching results and may return incomplete results.",
    }


@router.get("/issues")
def discover_issues(
    label: str = Query(default="good first issue"),
    language: str | None = None,
    per_page: int = Query(default=30, ge=1, le=100),
    page: int = Query(default=1, ge=1),
    token: str | None = Depends(get_github_token),
) -> dict[str, Any]:
    terms = [f'is:issue is:open label:"{label}"', "archived:false"]
    if language:
        terms.append(f"language:{language}")
    query = " ".join(terms)
    result = GitHubClient(token=token).search(query, "issues", per_page, page)
    return {
        "items": result.get("items", []),
        "total_count": result.get("total_count", 0),
        "incomplete_results": result.get("incomplete_results", False),
        "query": query,
        "page": page,
        "data_source": "GitHub Search API",
        "limit_disclosure": "GitHub Search exposes at most 1,000 matching results and may return incomplete results.",
    }
