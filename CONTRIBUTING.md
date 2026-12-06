# Contributing to RepoPilot

Thank you for helping improve RepoPilot. Contributions should be focused, tested, safe, and understandable.

## Before starting

1. Search existing issues and pull requests.
2. Open an issue before substantial product, schema, or architecture work.
3. For a security vulnerability, do not open a public issue. Follow [`SECURITY.md`](SECURITY.md).

## Development setup

```bash
pnpm install
python -m pip install -e ".[dev]"
Copy-Item .env.example .env  # PowerShell
python -m alembic upgrade head
```

Run the API and frontend in separate terminals:

```bash
python -m uvicorn app.main:app --reload --app-dir apps/api
pnpm --filter @repopilot/web dev
```

## Required checks

Run these before requesting review:

```bash
python -m ruff check apps/api
python -m ruff format --check apps/api
python -m mypy apps/api/app
python -m pytest
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Browser tests are required for user-facing workflow changes:

```bash
pnpm test:e2e
```

## Database changes

- Add or update an Alembic migration for every schema change.
- Keep migrations forward-compatible with the previous release.
- Add tests for constraints and authorization behavior.
- Never store raw GitHub access tokens.

## Safety requirements

Every change must preserve these boundaries:

- Never log, commit, or return OAuth tokens, AI keys, session secrets, or private repository content.
- Never execute plugin-provided code inside the API process.
- Never merge, close, publish, release, or otherwise modify GitHub content without an explicit user action.
- Never send private content to an AI provider without explicit consent.
- Never invent repository metrics. Health checks must expose observable evidence and documented weights.
- Validate all external identifiers and resource paths on the server.

## Pull requests

Use the repository pull-request template. Include:

- the problem and intended outcome;
- tests for the changed behavior;
- a security and privacy review;
- screenshots for meaningful UI changes;
- a rollback plan or migration notes when relevant.

Keep pull requests small enough to review. Refactoring and behavior changes should be separated when practical.

## Reporting bugs

Include the RepoPilot version, environment, minimal reproduction steps, and sanitized logs. Remove tokens, private content, usernames, and internal infrastructure details from attachments.

## Code of Conduct

Participation is governed by [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
