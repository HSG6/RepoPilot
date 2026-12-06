# Architecture Overview

RepoPilot is a monorepo with a React single-page application, a FastAPI service, and shared operational assets.

```text
Browser
  │  HTTPS
  ▼
Nginx / static host ──► React SPA (Vite build)
  │  /api/*
  ▼
FastAPI (uvicorn)
  ├── GitHub REST API (HTTPX, pagination, cache, retries, rate-limit mapping)
  ├── SQLAlchemy 2 ──► PostgreSQL (production) / SQLite (local)
  ├── Optional AI provider (server-side, explicit consent)
  └── GitHub OAuth (browser → GitHub → callback → signed session cookie)
```

## Repository layout

| Path | Responsibility |
| --- | --- |
| `apps/web` | React + TypeScript + Vite + Tailwind + shadcn-style UI primitives |
| `apps/api/app/routers` | HTTP endpoints grouped by domain |
| `apps/api/app/github` | GitHub REST client, pagination, caching, analytics, health scoring |
| `apps/api/app/services` | Reports, automations, plugins, OAuth, audit, AI adapter |
| `apps/api/app/models.py` | SQLAlchemy entities and constraints |
| `apps/api/alembic` | Database migrations |
| `apps/api/tests` | Pytest suite |
| `apps/web/src/pages` | Route-level screens |
| `apps/web/src/components` | Layout, shared, brand, and UI primitives |
| `tests/e2e` | Playwright browser scenarios |
| `infra` and root Docker files | Container and Compose runtime |
| `docs` | Operational and developer documentation |

## Frontend design

- **Routing:** React Router v7 with a public landing/login area and an authenticated application shell.
- **Server state:** TanStack Query. Mutations invalidate the affected query keys.
- **Client state:** Zustand. Only non-sensitive UI preferences (theme) are persisted to browser storage; authentication profiles and CSRF values are never persisted.
- **Internationalization:** `i18next` with complete `en` and `ar` dictionaries. `document.documentElement.dir` and `lang` are synchronized with the active language.
- **Motion:** Framer Motion inside `MotionConfig reducedMotion="user"`, plus a CSS `prefers-reduced-motion` fallback.
- **Theming:** CSS custom properties with a light default and a dark variant, driven by Tailwind color tokens.
- **API access:** a single `api()` helper attaches credentials, JSON encoding, the CSRF header, and normalized `ApiError` objects.

## Backend design

- **Framework:** FastAPI with a lifespan-managed startup that validates production secrets.
- **Persistence:** synchronous SQLAlchemy sessions. Sync route handlers are executed in FastAPI's worker threadpool.
- **Migrations:** Alembic with one authoritative initial migration.
- **Errors:** one structured envelope for every failure:

  ```json
  { "error": { "code": "invalid_csrf", "message": "The CSRF token is missing or invalid." } }
  ```

- **Middleware:** request IDs, security headers, a restricted CSP (with a dedicated policy for Swagger/ReDoc), CORS, and a per-client sliding-window rate limiter.
- **GitHub client:** validates repository identifiers, rejects absolute upstream URLs, fingerprints tokens for cache keys, retries transient failures, and maps GitHub errors to structured API errors.
- **Health analyzer:** 12 documented rules totaling 100 points, each returning evidence and a recommendation.

## Request flows

### Public repository exploration

1. Browser calls `GET /api/v1/discovery/repositories`.
2. The API validates query parameters and calls GitHub Search without a token when the visitor is anonymous.
3. GitHub responses are cached for a bounded TTL and returned with freshness and limit disclosures.

### OAuth sign-in

1. Browser opens `GET /api/v1/auth/github`.
2. The API signs a short-lived state value, stores it in an HTTP-only cookie, and redirects to GitHub.
3. GitHub redirects to `/api/v1/auth/github/callback` with `code` and `state`.
4. The API verifies the signed state against the cookie, exchanges the code, fetches the profile, encrypts the access token, and stores it with the user.
5. The API issues a signed HTTP-only session cookie plus a readable CSRF cookie bound to that session.

### Protected write

1. The browser sends the session cookie and `X-CSRF-Token`.
2. The API verifies cookie/header equality and that the token matches the value bound inside the signed session.
3. The resource is authorized against the user, workspace role, or tracked repository before any GitHub write occurs.

## Trust boundaries

| Boundary | Rule |
| --- | --- |
| Browser → API | Session cookie, CSRF header, input validation, rate limiting |
| API → GitHub | Server-side token only; least-privilege scopes; explicit write actions |
| API → AI provider | Optional; server-side; explicit consent for private content |
| Plugin registry | Declarative manifests only; no third-party code execution |
| Database | Encrypted tokens; foreign keys enforced; migrations applied by the entrypoint |

## Scaling notes

- The in-process cache is intentionally bounded. For multiple API replicas, replace it with a shared cache (Redis is already declared as an optional dependency and configuration).
- The sliding-window rate limiter is process-local. A multi-replica deployment should place a shared limiter at the edge.
- GitHub API quotas are per token. Tracked repositories are fetched with bounded pagination to limit quota consumption.
