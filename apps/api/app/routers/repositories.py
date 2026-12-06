from __future__ import annotations

from typing import Any
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, get_github_token, get_optional_user, require_csrf
from app.github.analytics import contributor_analytics, repository_activity
from app.github.client import GitHubClient
from app.github.health import analyze_repository
from app.models import Repository, RepositoryFavorite, User
from app.schemas import (
    CommentCreate,
    IssueCreate,
    IssueUpdate,
    PullRequestReviewCreate,
    RepositoryInput,
)
from app.security import parse_github_repository, repository_full_name
from app.services.audit import record_audit

router = APIRouter(prefix="/repositories", tags=["repositories"])


def _client(token: str | None) -> GitHubClient:
    return GitHubClient(token=token)


def _clean_params(params: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in params.items() if value is not None and value != ""}


@router.get("")
def list_repositories(
    user: User = Depends(get_current_user),
    token: str = Depends(get_github_token),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    accessible = _client(token).repositories_for_user()
    tracked = db.scalars(select(Repository).where(Repository.added_by_id == user.id)).all()
    favorites = {
        favorite.repository_id
        for favorite in db.scalars(
            select(RepositoryFavorite).where(RepositoryFavorite.user_id == user.id)
        ).all()
    }
    tracked_names = {repo.full_name.lower() for repo in tracked}
    items = []
    for repo in accessible:
        full_name = str(repo.get("full_name", ""))
        items.append(
            {
                "id": repo.get("id"),
                "full_name": full_name,
                "owner": (repo.get("owner") or {}).get("login"),
                "name": repo.get("name"),
                "description": repo.get("description"),
                "html_url": repo.get("html_url"),
                "private": repo.get("private", False),
                "language": repo.get("language"),
                "stars": repo.get("stargazers_count", 0),
                "forks": repo.get("forks_count", 0),
                "open_issues": repo.get("open_issues_count", 0),
                "default_branch": repo.get("default_branch"),
                "updated_at": repo.get("updated_at"),
                "tracked": full_name.lower() in tracked_names,
                "favorite": any(
                    tracked_repo.full_name.lower() == full_name.lower()
                    and tracked_repo.id in favorites
                    for tracked_repo in tracked
                ),
            }
        )
    return {
        "items": items,
        "total_accessible": len(items),
        "tracked_count": len(tracked),
        "source": "GitHub API",
    }


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_csrf)])
def add_repository(
    payload: RepositoryInput,
    request: Any,
    user: User = Depends(get_current_user),
    token: str = Depends(get_github_token),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    try:
        owner, repo = parse_github_repository(payload.url)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "invalid_repository_url", "message": str(exc)},
        ) from exc
    metadata = _client(token).repository(owner, repo)
    full_name = metadata.get("full_name", f"{owner}/{repo}")
    existing = db.scalar(
        select(Repository).where(
            Repository.owner_login == str(metadata.get("owner", {}).get("login", owner)).lower(),
            Repository.name == str(metadata.get("name", repo)).lower(),
        )
    )
    if not existing:
        existing = Repository(
            owner_login=str((metadata.get("owner") or {}).get("login", owner)).lower(),
            name=str(metadata.get("name", repo)).lower(),
            github_id=metadata.get("id"),
            full_name=full_name,
            html_url=metadata.get("html_url", f"https://github.com/{full_name}"),
            default_branch=metadata.get("default_branch"),
            visibility="private" if metadata.get("private") else "public",
            added_by_id=user.id,
        )
        db.add(existing)
        db.commit()
    record_audit(db, "repository.added", user.id, "repository", existing.id, request)
    return {"id": existing.id, "full_name": existing.full_name, "status": "tracked"}


@router.get("/{owner}/{repo}")
def repository_details(
    owner: str,
    repo: str,
    user: User | None = Depends(get_optional_user),
    token: str | None = Depends(get_github_token),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    full_name = repository_full_name(owner, repo)
    metadata = _client(token).repository(owner, repo)
    saved = db.scalar(
        select(Repository).where(
            Repository.owner_login == owner.lower(), Repository.name == repo.lower()
        )
    )
    favorite = False
    if user and saved:
        favorite = bool(
            db.scalar(
                select(RepositoryFavorite).where(
                    RepositoryFavorite.user_id == user.id,
                    RepositoryFavorite.repository_id == saved.id,
                )
            )
        )
    return {
        "repository": metadata,
        "full_name": full_name,
        "tracked": bool(saved),
        "favorite": favorite,
        "data_source": "GitHub REST API",
    }


@router.delete("/{owner}/{repo}", dependencies=[Depends(require_csrf)])
def remove_repository(
    owner: str,
    repo: str,
    request: Any,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    repository_full_name(owner, repo)
    saved = db.scalar(
        select(Repository).where(
            Repository.owner_login == owner.lower(),
            Repository.name == repo.lower(),
            Repository.added_by_id == user.id,
        )
    )
    if saved:
        db.delete(saved)
        db.commit()
    record_audit(db, "repository.removed", user.id, "repository", owner + "/" + repo, request)
    return {"status": "removed"}


@router.post("/{owner}/{repo}/favorite", dependencies=[Depends(require_csrf)])
def toggle_favorite(
    owner: str,
    repo: str,
    user: User = Depends(get_current_user),
    token: str = Depends(get_github_token),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    repository_full_name(owner, repo)
    metadata = _client(token).repository(owner, repo)
    full_name = metadata.get("full_name", f"{owner}/{repo}")
    saved = db.scalar(select(Repository).where(Repository.full_name == full_name))
    if not saved:
        saved = Repository(
            owner_login=owner.lower(),
            name=repo.lower(),
            github_id=metadata.get("id"),
            full_name=full_name,
            html_url=metadata.get("html_url"),
            default_branch=metadata.get("default_branch"),
            visibility="private" if metadata.get("private") else "public",
            added_by_id=user.id,
        )
        db.add(saved)
        db.commit()
    favorite = db.scalar(
        select(RepositoryFavorite).where(
            RepositoryFavorite.user_id == user.id,
            RepositoryFavorite.repository_id == saved.id,
        )
    )
    if favorite:
        db.delete(favorite)
        db.commit()
        return {"favorite": False}
    db.add(RepositoryFavorite(user_id=user.id, repository_id=saved.id))
    db.commit()
    return {"favorite": True}


@router.get("/{owner}/{repo}/health")
def repository_health(
    owner: str, repo: str, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    return analyze_repository(_client(token), owner, repo)


@router.get("/{owner}/{repo}/issues")
def repository_issues(
    owner: str,
    repo: str,
    state: str = Query(default="open", pattern="^(open|closed|all)$"),
    labels: str | None = None,
    assignee: str | None = None,
    milestone: str | None = None,
    sort: str = Query(default="updated", pattern="^(created|updated|comments)$"),
    per_page: int = Query(default=30, ge=1, le=100),
    page: int = Query(default=1, ge=1),
    token: str | None = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    params = _clean_params(
        {
            "state": state,
            "labels": labels,
            "assignee": assignee,
            "milestone": milestone,
            "sort": sort,
            "per_page": per_page,
            "page": page,
        }
    )
    result = _client(token).get(f"/repos/{quote(owner)}/{quote(repo)}/issues", params=params)
    items = (
        [item for item in result if "pull_request" not in item] if isinstance(result, list) else []
    )
    return {"items": items, "page": page, "per_page": per_page, "count": len(items)}


@router.get("/{owner}/{repo}/issues/{number}")
def issue_details(
    owner: str, repo: str, number: int, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    item = _client(token).get(f"/repos/{quote(owner)}/{quote(repo)}/issues/{number}")
    return {"issue": item}


@router.get("/{owner}/{repo}/issues/{number}/comments")
def issue_comments(
    owner: str, repo: str, number: int, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    items = _client(token).get(
        f"/repos/{quote(owner)}/{quote(repo)}/issues/{number}/comments", params={"per_page": 100}
    )
    return {"items": items if isinstance(items, list) else []}


@router.post(
    "/{owner}/{repo}/issues",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_issue(
    owner: str,
    repo: str,
    payload: IssueCreate,
    token: str = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    body: dict[str, Any] = {"title": payload.title, "body": payload.body}
    if payload.labels:
        body["labels"] = payload.labels
    if payload.assignees:
        body["assignees"] = payload.assignees
    if payload.milestone is not None:
        body["milestone"] = payload.milestone
    item = _client(token).post(f"/repos/{quote(owner)}/{quote(repo)}/issues", json=body)
    return {"issue": item}


@router.patch("/{owner}/{repo}/issues/{number}", dependencies=[Depends(require_csrf)])
def update_issue(
    owner: str,
    repo: str,
    number: int,
    payload: IssueUpdate,
    token: str = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    body = payload.model_dump(exclude_none=True)
    item = _client(token).patch(f"/repos/{quote(owner)}/{quote(repo)}/issues/{number}", json=body)
    return {"issue": item}


@router.post(
    "/{owner}/{repo}/issues/{number}/comments",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_issue_comment(
    owner: str,
    repo: str,
    number: int,
    payload: CommentCreate,
    token: str = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    item = _client(token).post(
        f"/repos/{quote(owner)}/{quote(repo)}/issues/{number}/comments", json=payload.model_dump()
    )
    return {"comment": item}


@router.get("/{owner}/{repo}/pulls")
def repository_pulls(
    owner: str,
    repo: str,
    state: str = Query(default="open", pattern="^(open|closed|all)$"),
    sort: str = Query(default="updated", pattern="^(created|updated|popularity|long-running)$"),
    per_page: int = Query(default=30, ge=1, le=100),
    page: int = Query(default=1, ge=1),
    token: str | None = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    result = _client(token).get(
        f"/repos/{quote(owner)}/{quote(repo)}/pulls",
        params={"state": state, "sort": sort, "per_page": per_page, "page": page},
    )
    items = result if isinstance(result, list) else []
    return {"items": items, "page": page, "per_page": per_page, "count": len(items)}


@router.get("/{owner}/{repo}/pulls/{number}")
def pull_details(
    owner: str, repo: str, number: int, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    item = _client(token).get(f"/repos/{quote(owner)}/{quote(repo)}/pulls/{number}")
    return {"pull_request": item}


@router.get("/{owner}/{repo}/pulls/{number}/files")
def pull_files(
    owner: str, repo: str, number: int, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    items = _client(token).paginate(
        f"/repos/{quote(owner)}/{quote(repo)}/pulls/{number}/files", max_items=3000, max_pages=30
    )
    return {"items": items, "count": len(items)}


@router.get("/{owner}/{repo}/pulls/{number}/commits")
def pull_commits(
    owner: str, repo: str, number: int, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    items = _client(token).paginate(
        f"/repos/{quote(owner)}/{quote(repo)}/pulls/{number}/commits", max_items=500, max_pages=5
    )
    return {"items": items, "count": len(items)}


@router.get("/{owner}/{repo}/pulls/{number}/reviews")
def pull_reviews(
    owner: str, repo: str, number: int, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    items = _client(token).get(
        f"/repos/{quote(owner)}/{quote(repo)}/pulls/{number}/reviews", params={"per_page": 100}
    )
    return {"items": items if isinstance(items, list) else []}


@router.post(
    "/{owner}/{repo}/pulls/{number}/reviews",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_csrf)],
)
def create_pull_review(
    owner: str,
    repo: str,
    number: int,
    payload: PullRequestReviewCreate,
    token: str = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    item = _client(token).post(
        f"/repos/{quote(owner)}/{quote(repo)}/pulls/{number}/reviews", json=payload.model_dump()
    )
    return {"review": item}


@router.get("/{owner}/{repo}/pulls/{number}/comments")
def pull_comments(
    owner: str, repo: str, number: int, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    items = _client(token).get(
        f"/repos/{quote(owner)}/{quote(repo)}/pulls/{number}/comments", params={"per_page": 100}
    )
    return {"items": items if isinstance(items, list) else []}


@router.get("/{owner}/{repo}/commits")
def repository_commits(
    owner: str,
    repo: str,
    per_page: int = Query(default=30, ge=1, le=100),
    page: int = Query(default=1, ge=1),
    sha: str | None = None,
    token: str | None = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    path = f"/repos/{quote(owner)}/{quote(repo)}/commits"
    if sha:
        path += f"/{quote(sha)}"
    result = _client(token).get(path, params={"per_page": per_page, "page": page})
    items = result if isinstance(result, list) else [result]
    return {"items": items, "page": page, "per_page": per_page, "count": len(items)}


@router.get("/{owner}/{repo}/contributors")
def repository_contributors(
    owner: str, repo: str, token: str | None = Depends(get_github_token)
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    return contributor_analytics(_client(token), owner, repo)


@router.get("/{owner}/{repo}/releases")
def repository_releases(
    owner: str,
    repo: str,
    per_page: int = Query(default=30, ge=1, le=100),
    page: int = Query(default=1, ge=1),
    token: str | None = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    result = _client(token).get(
        f"/repos/{quote(owner)}/{quote(repo)}/releases", params={"per_page": per_page, "page": page}
    )
    items = result if isinstance(result, list) else []
    return {"items": items, "page": page, "per_page": per_page, "count": len(items)}


@router.get("/{owner}/{repo}/analytics")
def repository_analytics(
    owner: str,
    repo: str,
    days: int = Query(default=30, ge=1, le=365),
    token: str | None = Depends(get_github_token),
) -> dict[str, Any]:
    repository_full_name(owner, repo)
    return repository_activity(_client(token), owner, repo, days)
