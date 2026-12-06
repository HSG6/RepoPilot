# Security Policy

## Supported versions

The latest released version receives security fixes. Because RepoPilot is currently pre-1.0, fixes may be delivered on the default branch and included in the next release.

| Version | Supported |
| --- | --- |
| `0.1.x` / current `main` | Yes |
| Older prereleases | No |

## Reporting a vulnerability

**Do not open a public issue for a suspected vulnerability.**

Use GitHub's private vulnerability reporting for this repository:

<https://github.com/HSG6/RepoPilot/security/advisories/new>

If private reporting is unavailable, open a public issue containing only a minimal request for a private contact channel—never exploit details, secrets, or private content.

Include, when safe:

- affected version or commit;
- deployment mode and relevant configuration;
- reproducible steps;
- expected and observed impact;
- a minimal proof of concept with all secrets removed.

Maintainers should acknowledge a complete report within seven days, provide an initial assessment within fourteen days, and coordinate disclosure with the reporter. There is no guaranteed bounty or SLA.

## Security boundaries

RepoPilot is designed so that:

- GitHub passwords are never collected.
- OAuth tokens are encrypted before database persistence.
- Tokens are not returned to the browser.
- Sessions use signed, HTTP-only, `SameSite=Lax` cookies.
- State-changing requests require double-submit CSRF validation.
- Public API routes do not require account access.
- Private resources remain subject to GitHub token permissions.
- Plugins are declarative and cannot execute code inside the API process.
- Automations are restricted to approved actions.
- Private AI processing requires explicit consent.

These controls reduce risk but do not eliminate it. A compromised host, browser extension, OAuth application, database, or AI provider can still affect an installation.

## Operator responsibilities

- Generate unique production secrets of at least 32 characters.
- Terminate TLS at a trusted reverse proxy.
- Configure `TRUSTED_PROXY_HOPS` to match the real proxy chain.
- Restrict network access to PostgreSQL and the API.
- Keep dependencies and the base container images patched.
- Back up the database and protect backups.
- Review OAuth scopes and AI provider settings.
- Rotate credentials after suspected exposure.
- Do not expose development servers directly to the internet.

## Supported deployment

The included Docker Compose stack and API image are the supported baseline. Other hosting environments are supported when they preserve the documented environment, proxy, cookie, and migration behavior.

## Security notes

Health scores are repository-hygiene indicators, not vulnerability scans or security certifications. AI-assisted content is not verified automatically. Always review automated output before acting on it.
