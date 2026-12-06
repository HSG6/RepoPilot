# Quick Start

## Option A: Docker Compose (recommended)

Prerequisites: Docker Engine 24+ with the Compose plugin.

```bash
git clone https://github.com/HSG6/RepoPilot.git
cd RepoPilot
cp .env.docker.example .env
```

Generate independent secrets for `POSTGRES_PASSWORD`, `SESSION_SECRET`, and `TOKEN_ENCRYPTION_KEY`. On PowerShell:

```powershell
$bytes = [Security.Cryptography.RandomNumberGenerator]::GetBytes(48)
$secret = [Convert]::ToBase64String($bytes)
"POSTGRES_PASSWORD=$secret" | Add-Content .env
"SESSION_SECRET=$secret" | Add-Content .env
"TOKEN_ENCRYPTION_KEY=$secret" | Add-Content .env
```

Start the stack:

```bash
docker compose up --build
```

- Web application: <http://localhost:8080>
- API documentation: <http://localhost:8080/api/docs>
- Health check: <http://localhost:8080/api/v1/health>

The API container applies `alembic upgrade head` before starting.

## Option B: Local development

Prerequisites: Python 3.11+, Node.js 22+, pnpm 11.17.0.

```bash
pnpm install
python -m pip install -e ".[dev]"
Copy-Item .env.example .env   # PowerShell
python -m alembic upgrade head
```

Terminal 1 — API:

```bash
python -m uvicorn app.main:app --reload --app-dir apps/api --port 8000
```

Terminal 2 — web application:

```bash
pnpm --filter @repopilot/web dev
```

Open <http://localhost:5173>. Vite proxies `/api` to `http://localhost:8000`.

## First steps without GitHub credentials

1. Open the landing page and explore public repositories through **Discovery**.
2. Open a public repository to view metadata and the health analysis.
3. Use the language toggle to switch to Arabic and verify the RTL layout.

No GitHub credentials are required for these flows.

## Enabling GitHub sign-in

1. Create a GitHub OAuth application.
2. Set the authorization callback URL to:

   ```text
   http://localhost:8000/api/v1/auth/github/callback
   ```

3. Fill in `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `.env`, then restart the API.

Full instructions: [`github-oauth.md`](github-oauth.md).

## Enabling the optional AI assistant

Set `AI_API_KEY`, `AI_MODEL`, and optionally `AI_API_BASE_URL` in `.env`. Any OpenAI-compatible chat-completions endpoint works. The feature remains optional and off by default.

## Common issues

| Symptom | Cause | Fix |
| --- | --- | --- |
| `github_not_configured` | Missing OAuth credentials | Set `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` |
| `invalid_csrf` | Cookie and header mismatch | Sign out and back in; do not block `repopilot_csrf` |
| `Production secrets must be unique values...` | Placeholder secrets in production | Generate real 32+ character secrets |
| Empty discovery results | GitHub rate limit or network policy | Check `X-RateLimit-*` headers and retry later |
| `database is unavailable` | Migration not applied or wrong URL | Run `python -m alembic upgrade head` and verify `DATABASE_URL` |
