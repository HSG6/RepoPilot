# RepoPilot

**Understand. Improve. Ship.**

RepoPilot is an open-source GitHub repository intelligence and maintenance workspace. It brings repository health, issues, pull requests, contributors, commits, releases, discovery, reports, safe automations, workspaces, and an optional AI assistant into one interface.

RepoPilot is an independent project and is **not affiliated with or endorsed by GitHub**.

## Highlights

- **Evidence-backed health scoring** — 12 documented checks, explicit weights, observable evidence, recommendations, and clear limitations. A score is a repository-hygiene indicator, not a security certification.
- **Real GitHub data** — GitHub REST API integration with pagination, bounded caching, retry handling, and explicit rate-limit errors. Public repositories and discovery work without signing in.
- **Safe account workflows** — GitHub OAuth with least-privilege default scopes, encrypted server-side tokens, signed HTTP-only sessions, and CSRF validation on write operations.
- **Useful project views** — dashboard, repository explorer, health, issues, pull requests, contributors, commits, releases, reports, workspaces, automations, notifications, and plugin registry.
- **Controlled extensions** — the plugin registry accepts declarative manifests only; third-party code is never imported into the API process.
- **Optional AI** — provider-independent server-side integration. Private content requires explicit consent and is never sent by default.
- **International UI** — complete English and Arabic interface dictionaries, RTL layout, responsive navigation, keyboard focus states, and reduced-motion support.

## Repository layout

```text
apps/
  api/                 FastAPI application, SQLAlchemy models, Alembic, services
  web/                 React + TypeScript + Vite + Tailwind application
docs/                  Architecture, deployment, health, security, and guides
.github/               CI, CodeQL, Dependabot, issue and PR templates
docker-compose.yml     Production-style PostgreSQL + API + web stack
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, Radix UI, TanStack Query, Zustand, Recharts, Framer Motion |
| Backend | Python 3.11+, FastAPI, Pydantic, SQLAlchemy 2, Alembic, HTTPX, cryptography |
| Data | PostgreSQL in production, SQLite for local development |
| Quality | Ruff, Mypy, Pytest, Vitest, Testing Library, ESLint, Playwright, CodeQL |

## Quick start with Docker

Docker Compose is the fastest complete setup. It starts PostgreSQL, applies migrations, serves the API, and serves the frontend through Nginx.

### 1. Prepare environment

```bash
cp .env.docker.example .env
```

On PowerShell:

```powershell
Copy-Item .env.docker.example .env
```

Generate independent secrets. Do not reuse these examples outside local development.

```powershell
# PowerShell
$session = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
$token = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
"POSTGRES_PASSWORD=$session" | Add-Content .env
"SESSION_SECRET=$session" | Add-Content .env
"TOKEN_ENCRYPTION_KEY=$token" | Add-Content .env
```

```bash
# macOS / Linux
printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -base64 48)" >> .env
printf 'SESSION_SECRET=%s\n' "$(openssl rand -base64 48)" >> .env
printf 'TOKEN_ENCRYPTION_KEY=%s\n' "$(openssl rand -base64 48)" >> .env
```

### 2. Start the stack

```bash
docker compose up --build
```

Open <http://localhost:8080>. API documentation is available at <http://localhost:8080/api/docs>.

The API is intentionally not published directly to the host in Compose. Nginx proxies `/api/` to it and forwards the client address using one trusted proxy hop.

## Local development

### Prerequisites

- Python 3.11 or newer
- Node.js 22 or newer
- pnpm 11.17.0

### Install

```bash
pnpm install
python -m pip install -e ".[dev]"
copy .env.example .env
python -m alembic upgrade head
```

PowerShell uses `Copy-Item .env.example .env` instead of `copy`.

### Run both applications

Terminal 1:

```bash
python -m uvicorn app.main:app --reload --app-dir apps/api --port 8000
```

Terminal 2:

```bash
pnpm --filter @repopilot/web dev
```

The web app runs at <http://localhost:5173> and proxies API calls to port `8000`.

### Environment

See [`.env.example`](.env.example) for all settings. Important variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLAlchemy database URL |
| `SESSION_SECRET` | Signs browser sessions and OAuth state |
| `TOKEN_ENCRYPTION_KEY` | Encrypts GitHub access tokens at rest |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth application credentials |
| `GITHUB_REDIRECT_URI` | Exact OAuth callback URL |
| `GITHUB_OAUTH_SCOPES` | Requested scopes; defaults to `read:user user:email` |
| `AI_API_KEY` / `AI_MODEL` | Optional server-side AI provider configuration |
| `TRUSTED_PROXY_HOPS` | Number of trusted reverse proxies before the API |

`GITHUB_CLIENT_SECRET`, `SESSION_SECRET`, `TOKEN_ENCRYPTION_KEY`, and `AI_API_KEY` are server-only. Never prefix them with `VITE_`.

## GitHub OAuth

Create a GitHub OAuth application and configure its callback URL:

```text
http://localhost:8000/api/v1/auth/github/callback
```

The default scopes expose only the signed-in user's public profile and email. To use private repositories, configure `GITHUB_OAUTH_SCOPES=read:user user:email repo` deliberately and review the implication for every deployment.

Full setup: [`docs/guides/github-oauth.md`](docs/guides/github-oauth.md).

## Health scoring

The score has 12 observable checks totaling 100 points:

| Check | Weight |
| --- | ---: |
| README presence | 15 |
| License presence | 10 |
| Contributing guide | 8 |
| Code of Conduct | 5 |
| Security policy | 7 |
| Continuous integration | 12 |
| Test configuration | 10 |
| Documentation directory | 8 |
| Issue activity | 10 |
| Pull request activity | 7 |
| Release activity | 4 |
| Dependency update signals | 4 |

Every result includes its weight, pass/fail state, severity, evidence URL, and recommendation. See [`docs/health-methodology.md`](docs/health-methodology.md).

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Create the production frontend bundle |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm test` | Run Vitest |
| `pnpm test:e2e` | Run Playwright browser tests |
| `python -m pytest` | Run backend tests |
| `python -m ruff check apps/api` | Lint Python |
| `python -m ruff format --check apps/api` | Check Python formatting |
| `python -m mypy apps/api/app` | Type-check the API |
| `python -m alembic upgrade head` | Apply database migrations |

## Testing

```bash
python -m pytest
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

The Playwright suite starts the built frontend and mocks GitHub-backed API responses, so it does not require credentials or mutate a real repository.

## Deployment

- The API and frontend can be deployed independently.
- Set `VITE_API_BASE_URL` when the API is hosted on a different origin.
- Use PostgreSQL in production and run `alembic upgrade head` during deployment.
- Terminate TLS at a trusted reverse proxy and set `TRUSTED_PROXY_HOPS` accurately.
- Production startup rejects weak or placeholder secrets.
- The included Nginx image proxies `/api/` and sets a restrictive frontend Content Security Policy.

See [`docs/deployment.md`](docs/deployment.md).

## Security and privacy

- GitHub passwords are never handled by RepoPilot.
- OAuth access tokens are encrypted before persistence and never sent to the browser.
- The browser receives a signed HTTP-only session cookie, not an access token.
- Every state-changing API request requires a matching CSRF cookie and header.
- GitHub write operations require an explicit user action and a token with sufficient permission.
- Automation actions are restricted to notification creation and report generation.
- AI processing is optional and requires consent for content marked private.
- Secrets and private repository content must not be included in issues, logs, or pull requests.

Read [`SECURITY.md`](SECURITY.md), [`PRIVACY.md`](PRIVACY.md), and [`docs/security.md`](docs/security.md).

## Documentation

- [`docs/architecture/overview.md`](docs/architecture/overview.md)
- [`docs/api.md`](docs/api.md)
- [`docs/guides/quick-start.md`](docs/guides/quick-start.md)
- [`docs/plugins.md`](docs/plugins.md)
- [`docs/ai-privacy.md`](docs/ai-privacy.md)
- [`docs/testing.md`](docs/testing.md)
- [`CHANGELOG.md`](CHANGELOG.md)

## Contributing

Contributions are welcome. Start with [`CONTRIBUTING.md`](CONTRIBUTING.md), open an issue for substantial changes, and include tests and a safety review in every pull request.

## License

[MIT](LICENSE) © 2026 HSG6
