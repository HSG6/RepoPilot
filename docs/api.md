# API Reference

Base URL in development: `http://localhost:8000/api/v1`

Interactive documentation: `/api/docs` (Swagger UI) and `/api/redoc`. The OpenAPI schema is served from `/api/openapi.json`.

## Conventions

- All responses are JSON except report exports, which return CSV or PDF.
- All errors use the envelope `{ "error": { "code", "message", "field_errors?" } }`.
- Every response includes `X-Request-ID`. Supplying `X-Request-ID` on a request is honored.
- `GET`, `HEAD`, and `OPTIONS` do not require CSRF. Every state-changing request requires:
  - the signed session cookie, and
  - the `X-CSRF-Token` header matching both the readable `repopilot_csrf` cookie and the value bound inside the signed session.
- Requests are limited by a sliding window (`RATE_LIMIT_PER_MINUTE`, default 120). Exceeding it returns `429` with `Retry-After`.

## Health

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | Public | Service status, database status, and GitHub configuration state |

## Authentication

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/auth/github` | Public | Starts the GitHub OAuth flow and sets a signed state cookie |
| GET | `/auth/github/callback` | Public | Completes OAuth, stores the encrypted token, and sets session cookies |
| GET | `/auth/me` | Public | Returns `{ authenticated, user }`; never fabricates an account |
| GET | `/auth/csrf` | Session | Returns the CSRF token bound to the current session |
| POST | `/auth/logout` | Session + CSRF | Revokes the GitHub token when possible and clears local session data |

## Dashboard

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/dashboard?days=30` | Optional | Aggregated metrics for tracked repositories; public data is used when signed out |

## Repositories

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/repositories` | Required | Tracked repositories and accessible totals |
| POST | `/repositories` | Required + CSRF | Track a repository by HTTPS GitHub URL |
| GET | `/repositories/{owner}/{repo}` | Optional | Repository metadata from GitHub |
| DELETE | `/repositories/{owner}/{repo}` | Required + CSRF | Stop tracking a repository |
| POST | `/repositories/{owner}/{repo}/favorite` | Required + CSRF | Mark a repository as a favorite |
| GET | `/repositories/{owner}/{repo}/health` | Optional | 100-point health analysis with evidence |
| GET | `/repositories/{owner}/{repo}/issues` | Optional | Issues (pull requests are excluded) |
| GET | `/repositories/{owner}/{repo}/issues/{number}` | Optional | Issue details |
| GET | `/repositories/{owner}/{repo}/issues/{number}/comments` | Optional | Issue comments |
| POST | `/repositories/{owner}/{repo}/issues/{number}/comments` | Required + CSRF | Add an issue comment (explicit user action) |
| PATCH | `/repositories/{owner}/{repo}/issues/{number}` | Required + CSRF | Update issue state, title, or body |
| GET | `/repositories/{owner}/{repo}/pulls` | Optional | Pull requests |
| GET | `/repositories/{owner}/{repo}/pulls/{number}` | Optional | Pull request details |
| GET | `/repositories/{owner}/{repo}/pulls/{number}/files` | Optional | Changed files |
| GET | `/repositories/{owner}/{repo}/pulls/{number}/commits` | Optional | Pull request commits |
| GET | `/repositories/{owner}/{repo}/pulls/{number}/reviews` | Optional | Pull request reviews |
| POST | `/repositories/{owner}/{repo}/pulls/{number}/reviews` | Required + CSRF | Submit a review |
| GET | `/repositories/{owner}/{repo}/pulls/{number}/comments` | Optional | Review comments |
| GET | `/repositories/{owner}/{repo}/commits` | Optional | Commit history |
| GET | `/repositories/{owner}/{repo}/contributors` | Optional | Contributor list |
| GET | `/repositories/{owner}/{repo}/releases` | Optional | Releases |
| GET | `/repositories/{owner}/{repo}/analytics` | Optional | Contributor and activity analytics |

## Discovery

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/discovery/repositories?q=&topic=&language=&sort=&per_page=` | Public | GitHub Search repositories with limit disclosure |
| GET | `/discovery/issues?label=&language=&per_page=` | Public | GitHub Search issues with limit disclosure |

## Reports

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/reports` | Required | Stored reports owned by the user or shared workspaces |
| POST | `/reports` | Required + CSRF | Generate a report for a repository and period |
| GET | `/reports/{id}` | Required | Report details |
| GET | `/reports/{id}/export?format=json\|csv\|pdf` | Required | Export a report |

## Automations

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/automations` | Required | List automations and recent runs |
| POST | `/automations` | Required + CSRF | Create an automation |
| GET | `/automations/{id}` | Required | Automation details |
| PATCH | `/automations/{id}` | Required + CSRF | Update an automation |
| DELETE | `/automations/{id}` | Required + CSRF | Delete an automation |
| POST | `/automations/{id}/run` | Required + CSRF | Execute an automation now and record the run |

Supported trigger types: `issue_opened`, `pull_request_opened`, `release_published`, `schedule`. Supported actions are restricted to notification creation and report generation.

## Workspaces

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/workspaces` | Required | Workspaces the user belongs to, with the user's role |
| POST | `/workspaces` | Required + CSRF | Create a workspace (the creator becomes owner) |
| GET | `/workspaces/{id}` | Required | Workspace details and members |
| POST | `/workspaces/{id}/members` | Required + CSRF + admin | Add or update a member role |
| PATCH | `/workspaces/{id}/settings` | Required + CSRF + admin | Update workspace settings |

Roles: `owner`, `admin`, `maintainer`, `member`, `viewer`.

## Plugins

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/plugins` | Required | Registry entries and installation state |
| POST | `/plugins` | Required + CSRF | Install a declarative plugin manifest |
| DELETE | `/plugins/{key}` | Required + CSRF | Remove an installed plugin |

The registry stores declarative metadata only. Plugin code is never imported or executed by the API process.

## Notifications and settings

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/notifications?unread_only=` | Required | Notifications for the user |
| POST | `/notifications/{id}/read` | Required + CSRF | Mark a notification as read |
| GET | `/settings` | Required | User preferences |
| PATCH | `/settings` | Required + CSRF | Update locale, theme, and notification preferences |

## AI assistant

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/ai/assist` | Required + CSRF | Generate an optional AI-assisted summary |

The request body carries the selected content, a task, and an explicit `consent` flag for private material. When AI is not configured, the endpoint returns a structured `ai_not_configured` error instead of pretending to answer.

## Status codes

| Code | Meaning |
| --- | --- |
| 200 / 201 | Success |
| 401 | Authentication required or GitHub authorization expired |
| 403 | CSRF failure, missing GitHub token, or insufficient workspace role |
| 404 | Resource not found or not visible with the current token |
| 422 | Validation error with `field_errors` |
| 429 | API rate limit or GitHub rate limit |
| 502 / 503 | Upstream GitHub or AI provider unavailable |
