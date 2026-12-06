# Security Model

This document describes the controls implemented in the current code. It is not a guarantee that a deployment is secure; operators remain responsible for their infrastructure.

## Authentication

- GitHub OAuth is the only sign-in path. GitHub passwords never reach RepoPilot.
- The OAuth `state` value is signed with `SESSION_SECRET`, stored in an HTTP-only cookie, expires after 10 minutes, and must match exactly on callback.
- The session cookie is a signed, HTTP-only, `SameSite=Lax` cookie with a 14-day lifetime.
- The profile returned by `/auth/me` contains no access token.

## Tokens

- GitHub access tokens are encrypted with Fernet before persistence. Any string may be used as `TOKEN_ENCRYPTION_KEY`; it is hashed into a valid key.
- Tokens are never returned to the browser, never logged, and never written into error messages.
- Cache keys use a truncated SHA-256 fingerprint of the token, never the token itself.
- Logout attempts token revocation and always clears the local copy.

## CSRF

State-changing endpoints require two matching values:

1. the readable `repopilot_csrf` cookie, and
2. the `X-CSRF-Token` request header,

and both must match the `csrf` value embedded inside the signed session. This is a signed double-submit scheme, so replacing the readable cookie with an attacker-controlled value does not help.

## Authorization

- Public repository endpoints work without an account.
- Tracked repositories, reports, automations, workspaces, plugins, notifications, and settings require a session.
- Workspace resources are additionally checked against the member role (`owner`, `admin`, `maintainer`, `member`, `viewer`).
- GitHub write operations require a valid server-side token and an explicit user action.

## Input validation

- Repository URLs must be HTTPS `github.com` URLs or `owner/repository` pairs.
- Owner and repository segments are matched against a restrictive character pattern and length limits.
- The GitHub client rejects absolute upstream URLs, preventing SSRF through a caller-supplied URL.
- Pydantic validates all request bodies; validation failures return a structured `field_errors` map.

## Rate limiting and upstream limits

- A sliding-window limiter protects `/api/v1` per client identity.
- Proxy headers are trusted only when `TRUSTED_PROXY_HOPS` is configured.
- GitHub `403`/`429` responses with an exhausted quota are mapped to `github_rate_limit_exceeded` with `Retry-After` and `X-RateLimit-Reset`.
- Transient GitHub failures are retried with bounded backoff.

## HTTP security headers

| Header | Value |
| --- | --- |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone, geolocation disabled |
| `Content-Security-Policy` | `default-src 'none'` for API responses; a separate relaxed policy for Swagger/ReDoc |

The frontend Nginx image adds its own CSP that allows only self-hosted scripts, Google Fonts, GitHub avatars, and same-origin API calls.

## Browser storage

- Only the theme preference is persisted in local storage.
- Authentication profiles and CSRF values are never persisted in browser storage.

## Plugins

The plugin registry is declarative. Manifests are validated and stored as metadata. No plugin-provided code is imported, evaluated, or executed inside the API process.

## AI

- The AI adapter runs server-side and is optional.
- Private content requires an explicit consent flag in the request.
- The provider key never reaches the browser.
- When the provider is unavailable, the API returns a structured error rather than fabricated content.

## Known limitations

- The sliding-window rate limiter and the TTL cache are process-local. A multi-replica deployment should use a shared store at the edge.
- The in-process cache is not encrypted; it holds GitHub responses, not tokens.
- Health scores are hygiene indicators, not vulnerability scans.
- A compromised host, browser extension, OAuth application, database, or AI provider is outside the application's control.
