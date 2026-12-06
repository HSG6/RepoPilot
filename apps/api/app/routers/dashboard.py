from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import UTC, datetime, timedelta
from typing import Any

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, get_github_token
from app.github.analytics import contributor_analytics
from app.github.client import GitHubClient
from app.github.health import analyze_repository
from app.models import Repository, RepositoryFavorite, User

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def dashboard(
    days: int = Query(default=30, ge=1, le=365),
    repository_ids: str | None = None,
    user: User = Depends(get_current_user),
    token: str = Depends(get_github_token),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    client = GitHubClient(token=token)
    query = select(Repository).where(Repository.added_by_id == user.id)
    tracked = db.scalars(query).all()
    selected_ids = {item.strip() for item in (repository_ids or "").split(",") if item.strip()}
    if selected_ids:
        tracked = [repo for repo in tracked if repo.id in selected_ids]
    tracked = tracked[:12]

    def repository_metrics(repo: Repository) -> dict[str, Any]:
        owner, name = repo.full_name.split("/", 1)
        metadata = client.repository(owner, name)
        commits = client.paginate(
            f"/repos/{owner}/{name}/commits",
            params={"since": (datetime.now(UTC) - timedelta(days=days)).isoformat()},
            max_items=100,
            max_pages=1,
        )
        releases = client.get(f"/repos/{owner}/{name}/releases", params={"per_page": 5})
        pulls = client.get(f"/repos/{owner}/{name}/pulls", params={"state": "open", "per_page": 10})
        issues = client.get(
            f"/repos/{owner}/{name}/issues", params={"state": "open", "per_page": 10}
        )
        actual_issues = (
            [item for item in issues if "pull_request" not in item]
            if isinstance(issues, list)
            else []
        )
        return {
            "id": repo.id,
            "full_name": repo.full_name,
            "html_url": repo.html_url,
            "stars": metadata.get("stargazers_count", 0),
            "forks": metadata.get("forks_count", 0),
            "open_issues_reported_by_github": metadata.get("open_issues_count", 0),
            "open_pull_requests_sampled": len(pulls) if isinstance(pulls, list) else 0,
            "open_issues_sampled": len(actual_issues),
            "recent_commits": [
                {
                    "sha": item.get("sha"),
                    "message": item.get("commit", {}).get("message"),
                    "author": item.get("commit", {}).get("author"),
                    "html_url": item.get("html_url"),
                }
                for item in commits[:8]
            ],
            "recent_releases": releases[:5] if isinstance(releases, list) else [],
            "updated_at": metadata.get("updated_at"),
        }

    repositories: list[dict[str, Any]] = []
    errors: list[dict[str, str]] = []
    with ThreadPoolExecutor(max_workers=4) as executor:
        futures = {executor.submit(repository_metrics, repo): repo for repo in tracked}
        for future in as_completed(futures):
            repo = futures[future]
            try:
                repositories.append(future.result())
            except Exception as exc:
                errors.append({"repository": repo.full_name, "message": str(exc)[:200]})
    repositories.sort(key=lambda item: item.get("full_name", ""))

    favorite_ids = {
        favorite.repository_id
        for favorite in db.scalars(
            select(RepositoryFavorite).where(RepositoryFavorite.user_id == user.id)
        ).all()
    }
    favorites = [repo for repo in tracked if repo.id in favorite_ids]
    contributor_summary = []
    if tracked:
        first = tracked[0]
        owner, name = first.full_name.split("/", 1)
        try:
            contributor_summary = contributor_analytics(client, owner, name).get(
                "contributors", []
            )[:8]
        except Exception:
            contributor_summary = []

    health_scores: list[dict[str, Any]] = []
    if tracked:
        health_repo = tracked[0]
        owner, name = health_repo.full_name.split("/", 1)
        try:
            health = analyze_repository(client, owner, name)
            health_scores = [
                {
                    "repository": health_repo.full_name,
                    "score": health["score"],
                    "level": health["level"],
                    "findings": sum(not check["passed"] for check in health["checks"]),
                }
            ]
        except Exception:
            health_scores = []

    totals = {
        "repositories": len(repositories),
        "stars": sum(item["stars"] for item in repositories),
        "forks": sum(item["forks"] for item in repositories),
        "open_issues_sampled": sum(item["open_issues_sampled"] for item in repositories),
        "open_pull_requests_sampled": sum(
            item["open_pull_requests_sampled"] for item in repositories
        ),
    }
    recent_activity: list[dict[str, Any]] = []
    for repository_data in repositories:
        recent_activity.extend(
            [
                {**commit, "repository": repository_data["full_name"], "type": "commit"}
                for commit in repository_data.get("recent_commits", [])[:3]
            ]
        )
        recent_activity.extend(
            [
                {
                    "id": release.get("id"),
                    "tag": release.get("tag_name"),
                    "name": release.get("name"),
                    "published_at": release.get("published_at"),
                    "html_url": release.get("html_url"),
                    "repository": repository_data["full_name"],
                    "type": "release",
                }
                for release in repository_data.get("recent_releases", [])[:2]
            ]
        )
    recent_activity.sort(
        key=lambda item: item.get("published_at") or (item.get("author") or {}).get("date") or "",
        reverse=True,
    )
    return {
        "generated_at": datetime.now(UTC).isoformat(),
        "period_days": days,
        "totals": totals,
        "repositories": repositories,
        "favorites": [
            {"id": repo.id, "full_name": repo.full_name, "html_url": repo.html_url}
            for repo in favorites
        ],
        "contributors": contributor_summary,
        "health": health_scores,
        "recent_activity": recent_activity[:30],
        "errors": errors,
        "data_source": "GitHub REST API",
    }
