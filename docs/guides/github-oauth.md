# GitHub OAuth Setup

RepoPilot uses GitHub OAuth for sign-in. GitHub passwords are never collected.

## 1. Create the OAuth application

In GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**.

| Field | Local value | Production value |
| --- | --- | --- |
| Application name | `RepoPilot (local)` | `RepoPilot` |
| Homepage URL | `http://localhost:5173` | `https://repopilot.example.com` |
| Authorization callback URL | `http://localhost:8000/api/v1/auth/github/callback` | `https://repopilot.example.com/api/v1/auth/github/callback` |

The callback URL must match `GITHUB_REDIRECT_URI` exactly.

## 2. Configure the API

```dotenv
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret
GITHUB_REDIRECT_URI=http://localhost:8000/api/v1/auth/github/callback
GITHUB_OAUTH_SCOPES=read:user user:email
```

Restart the API after changing environment variables.

## Scopes

| Scope | Grants | When to request it |
| --- | --- | --- |
| `read:user` | Public profile information | Default |
| `user:email` | Account email address | Default |
| `public_repo` | Read/write access to public repositories | Optional |
| `repo` | Full control of private repositories | Only when private repositories are required |
| `read:org` | Organization membership | Only for organization views |

The default is least privilege: `read:user user:email`.

Unrequested scopes are rejected at startup, so typos fail fast instead of silently broadening access.

## Docker Compose

In `.env`:

```dotenv
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret
GITHUB_REDIRECT_URI=http://localhost:8080/api/v1/auth/github/callback
```

The callback must point to the public URL of the Compose stack because Nginx proxies `/api/` to the API container.

## Flow

1. `GET /api/v1/auth/github` creates a signed, short-lived state value, stores it in the `repopilot_oauth_state` HTTP-only cookie, and redirects to GitHub.
2. GitHub authenticates the user and redirects back with `code` and `state`.
3. The API verifies that the state is correctly signed and matches the cookie. A mismatch aborts the flow.
4. The API exchanges the code for an access token, fetches the profile, encrypts the token with `TOKEN_ENCRYPTION_KEY`, and stores it with the user.
5. The API issues a signed HTTP-only session cookie and a CSRF cookie bound to that session.

## Revocation

`POST /api/v1/auth/logout` attempts to revoke the GitHub token, clears the stored token, and deletes the session and CSRF cookies. Users can also revoke access from their GitHub account settings.

## Security notes

- `GITHUB_CLIENT_SECRET` is server-only. Never expose it with a `VITE_` prefix.
- Keep `TRUSTED_PROXY_HOPS` accurate so client addresses and rate limiting remain meaningful behind a proxy.
- Production cookies are marked `Secure` automatically when `APP_ENV=production` or the frontend URL uses HTTPS.
- Tokens are encrypted at rest; only the server decrypts them for GitHub requests.
- The GitHub API client rejects absolute upstream URLs and uses a one-way token fingerprint in cache keys.

## GitHub Enterprise

Set `GITHUB_API_URL` and `GITHUB_WEB_URL` to the Enterprise endpoints and register the Enterprise callback URL in the OAuth application. Enterprise support is configuration-based and has not been validated against a live Enterprise tenant in this repository.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Redirects to GitHub then returns to `/login?error=invalid_oauth_state` | Cookie blocked, state mismatch, or callback URL mismatch |
| `github_sign_in_failed` | Wrong client secret, redirect URI mismatch, or expired code |
| `github_authorization_required` | The token was revoked or the requested scope was never granted |
| Works locally, fails in Docker | Callback URL points to the API container instead of the public URL |
