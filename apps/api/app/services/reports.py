from __future__ import annotations

import csv
import io
import json
from datetime import UTC, datetime
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.github.analytics import contributor_analytics
from app.github.client import GitHubClient
from app.github.health import analyze_repository
from app.security import repository_full_name


def generate_report_data(
    client: GitHubClient,
    report_type: str,
    full_name: str,
    period_start: datetime | None = None,
    period_end: datetime | None = None,
) -> dict[str, Any]:
    owner, repo = full_name.split("/", 1)
    repository_full_name(owner, repo)
    metadata = client.repository(owner, repo)
    base: dict[str, Any] = {
        "report_type": report_type,
        "repository": full_name,
        "period_start": period_start.isoformat() if period_start else None,
        "period_end": period_end.isoformat() if period_end else None,
        "generated_at": datetime.now(UTC).isoformat(),
        "data_source": "GitHub REST API",
    }

    if report_type == "health":
        base["health"] = analyze_repository(client, owner, repo)
        return base

    if report_type == "contributors":
        base["contributors"] = contributor_analytics(client, owner, repo)
        return base

    if report_type == "issues":
        issues = client.paginate(
            f"/repos/{owner}/{repo}/issues",
            params={"state": "all", "since": period_start.isoformat() if period_start else None},
            max_items=500,
            max_pages=5,
        )
        rows = [item for item in issues if "pull_request" not in item]
        base["items"] = [_issue_row(item) for item in rows]
        base["summary"] = {
            "total": len(rows),
            "open": sum(item.get("state") == "open" for item in rows),
        }
        return base

    if report_type == "pull_requests":
        pulls = client.paginate(
            f"/repos/{owner}/{repo}/pulls", params={"state": "all"}, max_items=500, max_pages=5
        )
        base["items"] = [_pull_row(item) for item in pulls]
        base["summary"] = {
            "total": len(pulls),
            "open": sum(item.get("state") == "open" for item in pulls),
            "merged_sampled": sum(bool(item.get("merged_at")) for item in pulls),
        }
        return base

    if report_type == "releases":
        releases = client.get(f"/repos/{owner}/{repo}/releases", params={"per_page": 100})
        base["items"] = [
            {
                "tag": item.get("tag_name"),
                "name": item.get("name"),
                "draft": item.get("draft"),
                "prerelease": item.get("prerelease"),
                "published_at": item.get("published_at"),
                "html_url": item.get("html_url"),
            }
            for item in releases
            if isinstance(releases, list)
        ]
        base["summary"] = {"total": len(base["items"])}
        return base

    if report_type == "weekly_activity":
        commits = client.paginate(
            f"/repos/{owner}/{repo}/commits",
            params={"since": period_start.isoformat() if period_start else None},
            max_items=500,
            max_pages=5,
        )
        pulls = client.paginate(
            f"/repos/{owner}/{repo}/pulls", params={"state": "all"}, max_items=300, max_pages=3
        )
        issues = client.paginate(
            f"/repos/{owner}/{repo}/issues", params={"state": "all"}, max_items=300, max_pages=3
        )
        actual_issues = [item for item in issues if "pull_request" not in item]
        base["items"] = {
            "commits_sampled": len(commits),
            "pull_requests_sampled": len(pulls),
            "issues_sampled": len(actual_issues),
            "recent_commits": [
                {
                    "sha": item.get("sha"),
                    "message": item.get("commit", {}).get("message"),
                    "date": item.get("commit", {}).get("author", {}).get("date"),
                }
                for item in commits[:30]
            ],
        }
        return base

    base["repository_overview"] = {
        "full_name": metadata.get("full_name"),
        "description": metadata.get("description"),
        "language": metadata.get("language"),
        "stars": metadata.get("stargazers_count", 0),
        "forks": metadata.get("forks_count", 0),
        "watchers": metadata.get("subscribers_count", metadata.get("watchers_count", 0)),
        "open_issues_count_reported_by_github": metadata.get("open_issues_count", 0),
        "default_branch": metadata.get("default_branch"),
        "created_at": metadata.get("created_at"),
        "updated_at": metadata.get("updated_at"),
        "license": (metadata.get("license") or {}).get("spdx_id"),
        "topics": metadata.get("topics", []),
    }
    return base


def _issue_row(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "number": item.get("number"),
        "title": item.get("title"),
        "state": item.get("state"),
        "author": (item.get("user") or {}).get("login"),
        "labels": [label.get("name") for label in item.get("labels", [])],
        "comments": item.get("comments", 0),
        "created_at": item.get("created_at"),
        "updated_at": item.get("updated_at"),
        "html_url": item.get("html_url"),
    }


def _pull_row(item: dict[str, Any]) -> dict[str, Any]:
    return {
        "number": item.get("number"),
        "title": item.get("title"),
        "state": item.get("state"),
        "draft": item.get("draft", False),
        "author": (item.get("user") or {}).get("login"),
        "head": item.get("head", {}).get("ref"),
        "base": item.get("base", {}).get("ref"),
        "created_at": item.get("created_at"),
        "updated_at": item.get("updated_at"),
        "merged_at": item.get("merged_at"),
        "html_url": item.get("html_url"),
    }


def report_to_csv(report: dict[str, Any]) -> bytes:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["report_type", "repository", "generated_at", "data_source"])
    writer.writerow(
        [
            report.get("report_type"),
            report.get("repository"),
            report.get("generated_at"),
            report.get("data_source"),
        ]
    )
    summary = report.get("summary") or report.get("repository_overview")
    if isinstance(summary, dict):
        writer.writerow(["summary", "", "", ""])
        for key, value in summary.items():
            writer.writerow(
                [
                    "summary",
                    key,
                    json.dumps(value, ensure_ascii=False)
                    if isinstance(value, dict | list)
                    else value,
                    "",
                ]
            )
    items = report.get("items")
    rows: list[dict[str, Any]] = []
    if isinstance(items, list):
        rows = items
    elif isinstance(items, dict):
        rows = [items]
    for item in rows:
        if not isinstance(item, dict):
            continue
        for key, value in item.items():
            writer.writerow(
                [
                    "item",
                    key,
                    json.dumps(value, ensure_ascii=False)
                    if isinstance(value, dict | list)
                    else value,
                ]
            )
    return output.getvalue().encode("utf-8-sig")


def report_to_pdf(report: dict[str, Any]) -> bytes:
    buffer = io.BytesIO()
    styles = getSampleStyleSheet()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=report.get("title", "RepoPilot report"),
        author="RepoPilot",
    )
    story = [
        Paragraph(str(report.get("title", "RepoPilot report")), styles["Title"]),
        Spacer(1, 6 * mm),
        Paragraph(
            f"Repository: {report.get('repository', 'N/A')} &nbsp; | &nbsp; Generated: {report.get('generated_at', 'N/A')}",
            styles["Normal"],
        ),
        Spacer(1, 4 * mm),
        Paragraph(
            "Source: GitHub REST API. This report reflects data visible at generation time.",
            styles["BodyText"],
        ),
        Spacer(1, 8 * mm),
    ]
    summary = report.get("summary") or report.get("repository_overview")
    if isinstance(summary, dict):
        table_data = [[str(key), str(value)] for key, value in summary.items()]
        table = Table(table_data, colWidths=[60 * mm, 100 * mm])
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F0F4F1")),
                    ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#17231D")),
                    ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#E3EAE5")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.extend([table, Spacer(1, 8 * mm)])
    if report.get("health"):
        health = report["health"]
        story.append(Paragraph(f"Health score: {health.get('score')}/100", styles["Heading2"]))
        for check in health.get("checks", []):
            marker = "Pass" if check.get("passed") else "Finding"
            story.append(
                Paragraph(
                    f"{marker}: {check.get('title')} — {check.get('recommendation')}",
                    styles["BodyText"],
                )
            )
    doc.build(story)
    return buffer.getvalue()
