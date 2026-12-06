# Testing Guide

## Layers

| Layer | Tool | Location | Scope |
| --- | --- | --- | --- |
| Backend unit and integration | Pytest + HTTPX | `apps/api/tests` | Security, GitHub client, health rules, automations, reports, API contracts |
| Frontend unit and component | Vitest + Testing Library | `apps/web/src/test`, `apps/web/src/pages` | Dictionaries, RTL, API helper, page behavior, markdown rendering |
| End-to-end browser | Playwright | `tests/e2e` | Public flow, auth guards, RTL, responsive navigation, discovery |
| Static analysis | Ruff, Mypy, ESLint, TypeScript | repository root | Style, typing, and correctness |

## Backend

```bash
python -m pytest
python -m pytest apps/api/tests/test_security.py -v
python -m pytest --cov=app --cov-report=term-missing
python -m ruff check apps/api
python -m ruff format --check apps/api
python -m mypy apps/api/app
```

The test suite uses an in-memory SQLite database with `StaticPool` and overrides the database dependency, so it never touches the development database.

### What the backend suite protects

- Token encryption round trip and decryption failure handling
- Session signing, expiry, and tamper rejection
- CSRF equality and session binding
- OAuth state verification and rejection of invalid callbacks
- Repository URL parsing, including rejection of non-HTTPS and off-GitHub URLs
- Absolute upstream URL rejection in the GitHub client (SSRF guard)
- GitHub pagination, not-found mapping, and rate-limit mapping
- Health scoring weights and evidence
- Automation condition validation and safe action execution
- Report generation and CSV/PDF export
- API error envelopes, authentication requirements, and rate-limit responses

## Frontend

```bash
pnpm test
pnpm test -- --coverage
pnpm typecheck
pnpm lint
pnpm build
```

The Vitest environment is `jsdom` with browser API polyfills in `apps/web/src/test/setup.ts`. The API is mocked at the `fetch` boundary.

## End-to-end

```bash
pnpm build
pnpm test:e2e
pnpm exec playwright test --ui
pnpm exec playwright show-report
```

The Playwright suite starts the built frontend with `vite preview` and mocks every GitHub-backed API route. It therefore requires **no GitHub credentials** and never mutates a real repository.

| Spec | Covers |
| --- | --- |
| `public.spec.ts` | Landing page without fabricated statistics, legal and documentation routes, 404 route, anonymous discovery |
| `auth.spec.ts` | Anonymous guard, authenticated dashboard, OAuth entry point |
| `i18n.spec.ts` | Arabic switch, `dir` and `lang` attributes, RTL navigation |
| `responsive.spec.ts` | Mobile menu behavior and sidebar reachability |

### Installing browsers

```bash
pnpm exec playwright install chromium
```

### Running a subset

```bash
pnpm exec playwright test --project=desktop-chromium
pnpm exec playwright test tests/e2e/i18n.spec.ts
pnpm exec playwright test --headed --debug
```

## CI

`.github/workflows/ci.yml` runs four jobs:

| Job | Checks |
| --- | --- |
| `backend` | Ruff lint, Ruff format, Mypy, Pytest with coverage |
| `frontend` | TypeScript, ESLint, Vitest, production build |
| `e2e` | Build, install Chromium, run Playwright |
| `containers` | Validate Compose configuration and build both images |

`.github/workflows/codeql.yml` runs CodeQL for Python and JavaScript/TypeScript.

## Writing new tests

- Backend: name the file `test_<area>.py` under `apps/api/tests`, use the provided `client`, `authenticated_client`, and `db` fixtures, and assert on the structured error envelope.
- Frontend: place component tests under `apps/web/src/test`, use `renderWithProviders`, and mock `fetch` rather than reaching into components.
- E2E: mock API routes with `page.route`, avoid asserting on implementation details, and keep every scenario independent of external services.

## Before opening a pull request

```bash
python -m ruff check apps/api
python -m ruff format --check apps/api
python -m mypy apps/api/app
python -m pytest
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```
