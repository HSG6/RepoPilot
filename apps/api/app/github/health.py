from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from app.github.client import GitHubClient, GitHubNotFound


@dataclass(frozen=True)
class HealthCheck:
    key: str
    title: str
    weight: int
    passed: bool
    severity: str
    evidence: str
    recommendation: str


HEALTH_RULES = [
    ("readme", "README presence", 15),
    ("license", "License presence", 10),
    ("contributing", "Contributing guide", 8),
    ("code_of_conduct", "Code of Conduct", 5),
    ("security", "Security policy", 7),
    ("ci", "Continuous integration", 12),
    ("tests", "Test configuration", 10),
    ("documentation", "Documentation directory", 8),
    ("issue_activity", "Issue activity", 10),
    ("pull_request_activity", "Pull request activity", 7),
    ("release_activity", "Release activity", 4),
    ("dependency_updates", "Dependency update signals", 4),
]


def _web_url(owner: str, repo: str, path: str) -> str:
    return f"https://github.com/{owner}/{repo}/blob/HEAD/{path}"


def analyze_repository(client: GitHubClient, owner: str, repo: str) -> dict[str, Any]:
    metadata = client.repository(owner, repo)
    default_branch = metadata.get("default_branch", "HEAD")
    checks: list[HealthCheck] = []

    def add(key: str, passed: bool, severity: str, evidence: str, recommendation: str) -> None:
        rule = next(item for item in HEALTH_RULES if item[0] == key)
        checks.append(
            HealthCheck(key, rule[1], rule[2], passed, severity, evidence, recommendation)
        )

    readme_exists = client.path_exists(owner, repo, "README.md")
    if not readme_exists:
        readme_exists = any(
            client.path_exists(owner, repo, name) for name in ("README.rst", "README", "README.txt")
        )
    add(
        "readme",
        readme_exists,
        "high" if not readme_exists else "info",
        _web_url(owner, repo, "README.md"),
        "Add a README describing the project, setup, and usage."
        if not readme_exists
        else "README found.",
    )

    license_exists = client.path_exists(owner, repo, "LICENSE")
    if not license_exists:
        license_exists = client.path_exists(owner, repo, "LICENSE.md")
    add(
        "license",
        license_exists,
        "high" if not license_exists else "info",
        _web_url(owner, repo, "LICENSE"),
        "Add a license file so reuse terms are clear."
        if not license_exists
        else "License file found.",
    )

    contributing = any(
        client.path_exists(owner, repo, path)
        for path in (".github/CONTRIBUTING.md", "CONTRIBUTING.md", "docs/CONTRIBUTING.md")
    )
    add(
        "contributing",
        contributing,
        "medium" if not contributing else "info",
        _web_url(owner, repo, "CONTRIBUTING.md"),
        "Document contribution and local development steps."
        if not contributing
        else "Contribution guide found.",
    )

    coc = any(
        client.path_exists(owner, repo, path)
        for path in ("CODE_OF_CONDUCT.md", ".github/CODE_OF_CONDUCT.md", "docs/CODE_OF_CONDUCT.md")
    )
    add(
        "code_of_conduct",
        coc,
        "medium" if not coc else "info",
        _web_url(owner, repo, "CODE_OF_CONDUCT.md"),
        "Add a code of conduct for a welcoming community." if not coc else "Code of Conduct found.",
    )

    security = any(
        client.path_exists(owner, repo, path)
        for path in ("SECURITY.md", ".github/SECURITY.md", "docs/SECURITY.md")
    )
    add(
        "security",
        security,
        "high" if not security else "info",
        _web_url(owner, repo, "SECURITY.md"),
        "Document how users should report security issues."
        if not security
        else "Security policy found.",
    )

    ci_paths = (
        ".github/workflows/ci.yml",
        ".github/workflows/ci.yaml",
        ".github/workflows/tests.yml",
        ".github/workflows/tests.yaml",
        ".gitlab-ci.yml",
        "azure-pipelines.yml",
        "Jenkinsfile",
    )
    ci_found = any(client.path_exists(owner, repo, path) for path in ci_paths)
    add(
        "ci",
        ci_found,
        "high" if not ci_found else "info",
        _web_url(owner, repo, ".github/workflows"),
        "Configure automated tests for pull requests."
        if not ci_found
        else "CI configuration found.",
    )

    test_paths = (
        "tests",
        "test",
        "spec",
        "pytest.ini",
        "tox.ini",
        "jest.config.js",
        "vitest.config.ts",
    )
    tests_found = any(client.path_exists(owner, repo, path) for path in test_paths)
    add(
        "tests",
        tests_found,
        "high" if not tests_found else "info",
        _web_url(owner, repo, "tests"),
        "Add an automated test suite and test configuration."
        if not tests_found
        else "Test configuration found.",
    )

    docs_found = any(client.path_exists(owner, repo, path) for path in ("docs", "documentation"))
    add(
        "documentation",
        docs_found,
        "low" if not docs_found else "info",
        _web_url(owner, repo, "docs"),
        "Add structured documentation for users and contributors."
        if not docs_found
        else "Documentation found.",
    )

    issues = client.paginate(
        f"/repos/{owner}/{repo}/issues",
        params={"state": "all", "sort": "updated"},
        max_items=100,
        max_pages=2,
    )
    actual_issues = [item for item in issues if "pull_request" not in item]
    recent_issue = max(
        (item.get("updated_at", "") for item in actual_issues),
        default="",
    )
    issue_activity = bool(actual_issues) and bool(recent_issue)
    add(
        "issue_activity",
        issue_activity,
        "medium" if not issue_activity else "info",
        f"https://github.com/{owner}/{repo}/issues",
        "Start reviewing and responding to issues."
        if not issue_activity
        else "Issue activity observed.",
    )

    pulls = client.paginate(
        f"/repos/{owner}/{repo}/pulls",
        params={"state": "all", "sort": "updated"},
        max_items=100,
        max_pages=2,
    )
    pr_activity = bool(pulls)
    add(
        "pull_request_activity",
        pr_activity,
        "medium" if not pr_activity else "info",
        f"https://github.com/{owner}/{repo}/pulls",
        "Start merging community pull requests."
        if not pr_activity
        else "Pull request activity observed.",
    )

    releases = client.get(f"/repos/{owner}/{repo}/releases", params={"per_page": 1})
    release_activity = bool(isinstance(releases, list) and releases)
    add(
        "release_activity",
        release_activity,
        "low" if not release_activity else "info",
        f"https://github.com/{owner}/{repo}/releases",
        "Publish versioned releases with clear release notes."
        if not release_activity
        else "Release activity observed.",
    )

    dependency_updates = any(
        client.path_exists(owner, repo, path)
        for path in (
            ".github/dependabot.yml",
            ".github/dependabot.yaml",
            "renovate.json",
            ".renovaterc",
        )
    )
    add(
        "dependency_updates",
        dependency_updates,
        "medium" if not dependency_updates else "info",
        _web_url(owner, repo, ".github/dependabot.yml"),
        "Configure Dependabot or Renovate for dependency update signals."
        if not dependency_updates
        else "Dependency update configuration found.",
    )

    score = sum(check.weight for check in checks if check.passed)
    if score >= 85:
        level = "excellent"
    elif score >= 70:
        level = "good"
    elif score >= 50:
        level = "needs_attention"
    else:
        level = "needs_improvement"

    return {
        "repository": f"{owner}/{repo}",
        "score": score,
        "maximum_score": 100,
        "level": level,
        "generated_at": datetime.now(UTC).isoformat(),
        "default_branch": default_branch,
        "checks": [
            {
                "key": check.key,
                "title": check.title,
                "weight": check.weight,
                "passed": check.passed,
                "severity": check.severity,
                "evidence": check.evidence,
                "recommendation": check.recommendation,
            }
            for check in checks
        ],
        "methodology": {
            "description": "Each documented rule contributes its stated weight when the observable file or activity signal is present.",
            "rules": [
                {
                    "key": key,
                    "title": title,
                    "weight": weight,
                    "evidence_type": "repository file or activity",
                }
                for key, title, weight in HEALTH_RULES
            ],
            "limitations": "This score is a repository hygiene indicator, not a security certification or quality guarantee.",
        },
        "observed_activity": {
            "issues_sampled": len(actual_issues),
            "pull_requests_sampled": len(pulls),
            "latest_issue_update": recent_issue or None,
        },
    }


def calculate_health(client: GitHubClient, owner: str, repo: str) -> dict[str, Any]:
    try:
        return analyze_repository(client, owner, repo)
    except GitHubNotFound:
        raise
