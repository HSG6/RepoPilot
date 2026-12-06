from app.github.health import analyze_repository


class FakeHealthClient:
    def __init__(self, paths: set[str]) -> None:
        self.paths = paths

    def repository(self, owner: str, repo: str) -> dict:
        return {"default_branch": "main"}

    def path_exists(self, owner: str, repo: str, path: str) -> bool:
        return path in self.paths

    def paginate(
        self, path: str, params: dict | None = None, max_items: int = 100, max_pages: int = 20
    ) -> list:
        if "/issues" in path:
            return [{"number": 1, "updated_at": "2026-01-01T00:00:00Z"}]
        if "/pulls" in path:
            return [{"number": 2}]
        return []

    def get(self, path: str, params: dict | None = None) -> list:
        if "/releases" in path:
            return [{"tag_name": "v1.0.0"}]
        return []


def test_health_score_uses_documented_weights() -> None:
    client = FakeHealthClient(
        {
            "README.md",
            "LICENSE",
            ".github/CONTRIBUTING.md",
            "CODE_OF_CONDUCT.md",
            "SECURITY.md",
            ".github/workflows/ci.yml",
            "tests",
            "docs",
            ".github/dependabot.yml",
        }
    )
    report = analyze_repository(client, "owner", "repo")  # type: ignore[arg-type]
    assert report["score"] == 100
    assert report["maximum_score"] == 100
    assert report["level"] == "excellent"
    assert all(check["passed"] for check in report["checks"])
    assert sum(rule["weight"] for rule in report["methodology"]["rules"]) == 100


def test_health_report_exposes_evidence_and_limitations() -> None:
    client = FakeHealthClient(set())
    report = analyze_repository(client, "owner", "repo")  # type: ignore[arg-type]
    assert report["score"] == 21
    assert report["level"] == "needs_improvement"
    assert report["checks"][0]["evidence"].startswith("https://github.com/")
    assert "not a security certification" in report["methodology"]["limitations"]
