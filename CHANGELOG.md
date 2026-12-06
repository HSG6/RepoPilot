# Changelog

All notable changes to RepoPilot are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project intends to follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Production API and web containers, PostgreSQL Compose stack, Nginx reverse proxy, and migration entrypoint.
- GitHub Actions CI for Ruff, Mypy, Pytest, TypeScript, ESLint, Vitest, production build, Playwright, and container builds.
- CodeQL analysis, Dependabot configuration, structured issue forms, and a pull-request safety template.
- Repository health methodology, API guide, deployment guide, plugin boundary, AI privacy guide, testing guide, and brand guidelines.
- Original SVG favicon, application icons, social preview, and web app manifest.

### Changed

- OAuth session and CSRF values now share the same verified token.
- OAuth callback cookies are attached directly to the redirect response.
- Proxy-derived rate-limit identities are used only when trusted proxy hops are configured.
- GitHub cache keys use a one-way token fingerprint and reject absolute upstream URLs.
- Production startup rejects weak, short, or placeholder secrets.
- SQLite connections enable foreign-key enforcement.
- The landing preview no longer presents fabricated repository statistics.

### Security

- Authentication profile and CSRF material are no longer persisted in browser storage.
- API documentation receives a compatible, restricted Content Security Policy.
- GitHub token handling avoids retaining raw tokens in cache-key text.

## [0.1.0] - 2026-12-06

### Added

- Initial React and TypeScript interface with responsive navigation, command palette, English and Arabic RTL support, light/dark themes, and reduced-motion handling.
- FastAPI REST API with SQLAlchemy models, Alembic migration, structured errors, request IDs, and rate limiting.
- GitHub OAuth, encrypted token persistence, repository, issue, pull request, commit, release, contributor, analytics, and discovery integrations.
- Transparent 12-check health scoring with evidence and recommendations.
- Dashboard, repository explorer, health, issues, pull requests, contributors, commits, releases, discovery, automations, reports, workspaces, plugins, notifications, AI assistant, and developer toolkit.
- Backend and frontend automated test foundations.

[Unreleased]: https://github.com/HSG6/RepoPilot/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/HSG6/RepoPilot/releases/tag/v0.1.0
