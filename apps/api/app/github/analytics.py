from __future__ import annotations

from collections import Counter
from datetime import UTC, datetime
from typing import Any

from app.github.client import GitHubClient


def contributor_analytics(client: GitHubClient, owner: str, repo: str) -> dict[str, Any]:
    contributors = client.contributors(owner, repo)
    pulls = client.paginate(
        f"/repos/{owner}/{repo}/pulls", params={"state": "all"}, max_items=300, max_pages=3
    )
    issues = client.paginate(
        f"/repos/{owner}/{repo}/issues", params={"state": "all"}, max_items=300, max_pages=3
    )
    actual_issues = [item for item in issues if "pull_request" not in item]

    contributor_map: dict[str, dict[str, Any]] = {}
    for item in contributors:
        login = item.get("login") or "unknown"
        contributor_map[login] = {
            "login": login,
            "avatar_url": item.get("avatar_url"),
            "contributions": item.get("contributions", 0),
            "type": item.get("type", "User"),
            "pull_requests": 0,
            "issues": 0,
            "first_seen": item.get("contributions") is not None,
        }

    for pull in pulls:
        login = (pull.get("user") or {}).get("login")
        if login:
            entry = contributor_map.setdefault(login, {"login": login, "contributions": 0})
            entry["pull_requests"] += 1
    for issue in actual_issues:
        login = (issue.get("user") or {}).get("login")
        if login:
            entry = contributor_map.setdefault(login, {"login": login, "contributions": 0})
            entry["issues"] += 1

    events = client.paginate(
        f"/repos/{owner}/{repo}/events", params={"per_page": 100}, max_items=300, max_pages=3
    )
    event_types = Counter(event.get("type") for event in events if event.get("type"))
    monthly: Counter[str] = Counter()
    for event in events:
        created_at = event.get("created_at")
        if created_at:
            monthly[created_at[:7]] += 1

    return {
        "repository": f"{owner}/{repo}",
        "generated_at": datetime.now(UTC).isoformat(),
        "contributors": sorted(
            contributor_map.values(), key=lambda item: item.get("contributions", 0), reverse=True
        ),
        "totals": {
            "contributors": len(contributors),
            "pull_requests_sampled": len(pulls),
            "issues_sampled": len(actual_issues),
            "events_sampled": len(events),
        },
        "activity": {
            "event_types": dict(event_types),
            "monthly": [
                {"month": month, "count": count} for month, count in sorted(monthly.items())
            ],
        },
        "methodology": "Counts are based on GitHub API records available to the current token and are not inferred from personal attributes.",
    }


def repository_activity(
    client: GitHubClient, owner: str, repo: str, days: int = 30
) -> dict[str, Any]:
    metadata = client.repository(owner, repo)
    commits = client.paginate(
        f"/repos/{owner}/{repo}/commits", params={"since": _since(days)}, max_items=300, max_pages=3
    )
    pulls = client.paginate(
        f"/repos/{owner}/{repo}/pulls", params={"state": "all"}, max_items=200, max_pages=2
    )
    issues = client.paginate(
        f"/repos/{owner}/{repo}/issues", params={"state": "all"}, max_items=200, max_pages=2
    )
    actual_issues = [item for item in issues if "pull_request" not in item]
    daily = Counter(
        (item.get("commit", {}).get("author", {}).get("date") or "")[:10] for item in commits
    )
    return {
        "repository": f"{owner}/{repo}",
        "generated_at": datetime.now(UTC).isoformat(),
        "period_days": days,
        "totals": {
            "stars": metadata.get("stargazers_count", 0),
            "forks": metadata.get("forks_count", 0),
            "watchers": metadata.get("subscribers_count", metadata.get("watchers_count", 0)),
            "open_issues_reported_by_github": metadata.get("open_issues_count", 0),
            "commits_sampled": len(commits),
            "pull_requests_sampled": len(pulls),
            "issues_sampled": len(actual_issues),
        },
        "daily_commits": [
            {"date": date, "count": count} for date, count in sorted(daily.items()) if date
        ],
        "recent_commits": [
            {
                "sha": item.get("sha"),
                "message": item.get("commit", {}).get("message"),
                "author": item.get("commit", {}).get("author", {}),
                "html_url": item.get("html_url"),
            }
            for item in commits[:20]
        ],
    }


def _since(days: int) -> str:
    from datetime import timedelta

    return (datetime.now(UTC) - timedelta(days=max(1, min(days, 365)))).isoformat()
