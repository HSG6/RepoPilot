# Deployment Guide

RepoPilot ships as three components: a PostgreSQL database, a FastAPI service, and a static frontend served by Nginx. The API and frontend can also be hosted independently.

## Container images

| Image | Build | Purpose |
| --- | --- | --- |
| API | `docker build -f apps/api/Dockerfile .` | FastAPI application on `uvicorn` |
| Web | `docker build -f apps/web/Dockerfile .` | Nginx serving the Vite build |

The API image runs as an unprivileged user, applies migrations through `apps/api/docker-entrypoint.sh`, and exposes a health check at `/api/v1/health`.

## Docker Compose

```bash
cp .env.docker.example .env
# Fill POSTGRES_PASSWORD, SESSION_SECRET, TOKEN_ENCRYPTION_KEY
docker compose up --build -d
docker compose logs -f api
```

Compose exposes only the web container (`8080`). Nginx proxies `/api/` to the API container and forwards the client address using one trusted proxy hop.

### Environment reference

| Variable | Required | Notes |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | Yes | Database password |
| `SESSION_SECRET` | Yes | 32+ random characters |
| `TOKEN_ENCRYPTION_KEY` | Yes | 32+ random characters; any string is hashed into a Fernet key |
| `DATABASE_URL` | Compose sets it | Use `postgresql+psycopg://...` in production |
| `APP_ENV` | Yes (`production`) | Enables strict secret validation and secure cookies |
| `FRONTEND_URL` | Yes | Public frontend origin; used for OAuth redirects and CORS |
| `CORS_ORIGINS` | Yes | Comma-separated allowed origins |
| `TRUSTED_PROXY_HOPS` | Yes | Number of trusted proxies in front of the API |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | For OAuth | Server-only |
| `GITHUB_REDIRECT_URI` | For OAuth | Must be publicly reachable |
| `AI_API_KEY` / `AI_MODEL` | Optional | Server-only AI provider |

Production startup fails fast when secrets are short, placeholder, or identical to the development defaults.

## Split deployment

### Frontend

Build and serve the static bundle:

```bash
pnpm --filter @repopilot/web build
```

Publish `apps/web/dist` to any static host (Nginx, Caddy, Cloudflare Pages, Vercel). Set `VITE_API_BASE_URL` to the API origin at build time when the API is on a different origin.

`apps/web/vercel.json` contains SPA rewrites and security headers for Vercel-style hosts.

### API

```bash
python -m pip install -e ".[dev]"
python -m alembic upgrade head
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --proxy-headers
```

Run at least two workers behind a process supervisor. Apply migrations as a release step before starting new workers.

## Reverse proxy requirements

1. Terminate TLS at the proxy.
2. Forward `Host`, `X-Forwarded-For`, and `X-Forwarded-Proto`.
3. Set `TRUSTED_PROXY_HOPS` to the exact number of proxies between the client and the API.
4. Preserve `Set-Cookie` headers and do not rewrite `/api` paths.

Nginx example:

```nginx
location /api/ {
    proxy_pass http://api:8000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## Database migrations

```bash
python -m alembic current
python -m alembic upgrade head
python -m alembic downgrade -1   # rollback one revision
```

Back up PostgreSQL before applying migrations:

```bash
pg_dump "$DATABASE_URL" > backup.sql
```

## Health and observability

- `GET /api/v1/health` reports `status`, `database`, and `github` configuration state.
- `X-Request-ID` is present on every response and echoed from the request when supplied.
- API logs are structured text lines suitable for collection by any log shipper.

## Security checklist before going live

- [ ] Unique 32+ character `SESSION_SECRET` and `TOKEN_ENCRYPTION_KEY`
- [ ] `APP_ENV=production`
- [ ] HTTPS everywhere, `FRONTEND_URL` uses `https://`
- [ ] `CORS_ORIGINS` limited to the real frontend origin
- [ ] `TRUSTED_PROXY_HOPS` matching the real proxy chain
- [ ] OAuth callback URL registered and matching `GITHUB_REDIRECT_URI`
- [ ] PostgreSQL not exposed publicly
- [ ] Backups scheduled and restore tested
- [ ] `GITHUB_OAUTH_SCOPES` reviewed (least privilege)
- [ ] AI provider configured only if required, with private-data consent enabled

## Rollback

1. Keep the previous container image tag.
2. Stop write traffic.
3. `python -m alembic downgrade <revision>` if the migration is reversible.
4. Redeploy the previous image.

Schema changes should be additive and forward-compatible so a rollback does not require destructive migration steps.
