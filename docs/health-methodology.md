# Repository Health Methodology

RepoPilot computes a **repository hygiene indicator** from observable GitHub data. It is **not** a security certification, a vulnerability scan, a quality guarantee, or a ranking of maintainers.

## Score model

The score is the sum of the weights of passing checks, out of **100**. Each failed check simply contributes zero.

| # | Check | Weight | Passes when |
| --- | --- | ---: | --- |
| 1 | README presence | 15 | `README.md`, `README.rst`, `README`, or `README.txt` exists on the default branch |
| 2 | License presence | 10 | `LICENSE` or `LICENSE.md` exists |
| 3 | Contributing guide | 8 | `.github/CONTRIBUTING.md`, `CONTRIBUTING.md`, or `docs/CONTRIBUTING.md` exists |
| 4 | Code of Conduct | 5 | `CODE_OF_CONDUCT.md`, `.github/CODE_OF_CONDUCT.md`, or `docs/CODE_OF_CONDUCT.md` exists |
| 5 | Security policy | 7 | `SECURITY.md`, `.github/SECURITY.md`, or `docs/SECURITY.md` exists |
| 6 | Continuous integration | 12 | A known CI configuration exists (GitHub Actions, GitLab CI, Azure Pipelines, or Jenkins) |
| 7 | Test configuration | 10 | A `tests`, `test`, or `spec` directory exists, or a known test runner configuration is present |
| 8 | Documentation directory | 8 | A `docs` or `documentation` directory exists |
| 9 | Issue activity | 10 | At least one issue exists in the repository |
| 10 | Pull request activity | 7 | At least one pull request exists in the repository |
| 11 | Release activity | 4 | At least one release exists |
| 12 | Dependency update signals | 4 | Dependabot, Renovate, or a dependency-update workflow configuration is detected |

Total: **100 points**.

## Evidence

Every check returns:

```json
{
  "key": "readme",
  "title": "README presence",
  "weight": 15,
  "passed": false,
  "severity": "high",
  "evidence": "https://github.com/owner/repo/blob/HEAD/README.md",
  "recommendation": "Add a README describing the project, setup, and usage."
}
```

- `evidence` points to the exact path or GitHub page used for the decision, so a maintainer can verify it.
- `severity` is `high`, `medium`, `low`, or `info`. Passing checks are reported as `info`.
- `recommendation` states the concrete next step for failing checks.

## Levels

| Level | Range | Meaning |
| --- | --- | --- |
| Excellent | 85–100 | Strong hygiene signals across documentation, automation, and activity |
| Good | 70–84 | Solid foundation with a few clear gaps |
| Fair | 50–69 | Several important signals are missing |
| Needs attention | 0–49 | Major documentation, policy, or automation gaps |

Levels are labels for prioritization, not a judgement about the people behind the repository.

## Data sources and limits

- Repository metadata, file existence, issues, pull requests, and releases come from the GitHub REST API.
- File-existence checks are limited to the default branch.
- Activity checks only require **presence** of issues, pull requests, or releases. They do not judge response time, quality, or sentiment.
- A private repository is only visible when the connected token grants access.
- GitHub API results can be incomplete for archived, very large, or restricted repositories. A missing signal is reported as a failed check with evidence, never as a hidden assumption.
- Results are cached for a bounded TTL, so a score may lag behind the live repository.

## What the score does not measure

- Vulnerabilities in dependencies or source code
- Test coverage or code quality
- Maintainer responsiveness, contributor sentiment, or individual performance
- Compliance with any legal, organizational, or industry standard
- Whether CI actually passes — only its presence is detected

## Reproducing a score

1. Open the repository page in RepoPilot.
2. Open the **Health** tab.
3. Compare each evidence link with the live repository.
4. Run the analysis again after pushing changes; the result refreshes when the cache expires or is invalidated.

The methodology is implemented in `apps/api/app/github/health.py`, and the rules are covered by `apps/api/tests/test_health.py`.
