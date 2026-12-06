# AI Privacy Guide

The AI assistant is an **optional** layer. No core feature depends on it.

## Principles

1. **Server-side only.** The provider key and requests live in the API. The browser never receives the key and never calls the provider directly.
2. **Explicit consent for private content.** Content marked private is rejected unless the request carries an explicit consent flag.
3. **No fabrication.** When the provider is not configured or fails, the API returns a structured error. It never returns a plausible-looking placeholder answer.
4. **Labeled output.** Responses are identified as AI-assisted in the interface and must be reviewed before use.
5. **Bounded payload.** The amount of content sent is capped by `AI_MAX_CONTENT_CHARS` (default 12,000 characters).

## Configuration

```dotenv
AI_PROVIDER=openai-compatible
AI_API_BASE_URL=https://api.openai.com/v1
AI_API_KEY=
AI_MODEL=
AI_MAX_CONTENT_CHARS=12000
```

`AI_API_BASE_URL` must point to an endpoint that implements the OpenAI-style `POST /chat/completions` contract. Any compatible provider works.

`AI_API_KEY` is server-only. Never prefix it with `VITE_`.

## Request flow

```text
Browser → POST /api/v1/ai/assist (session + CSRF)
             │
             ├─ content is marked private and consent is false → 403 privacy_consent_required
             ├─ provider is not configured                     → 503 ai_not_configured
             │
             └─ server → provider /chat/completions → response → browser
```

## Privacy classification

| Content type | Consent required | Recommendation |
| --- | --- | --- |
| Public repository metadata | No | Safe to process |
| Public issue or pull request text | No | Review for personal data |
| Private repository metadata | Yes | Confirm your provider's terms first |
| Private issue, pull request, or comment body | Yes | Avoid unless contractually permitted |
| Source code, secrets, credentials | Always prohibited | Never send credentials to an AI provider |

## What is never sent

- GitHub access tokens, session cookies, or CSRF values
- Database connection strings or environment secrets
- Content from repositories the connected token cannot access
- Data from other users' workspaces, reports, or automations

## Provider-side processing

The configured provider's own retention, training, and residency policies apply in addition to this document. Operators must evaluate those terms before enabling the feature for private repositories.

## Disabling the feature

Leave `AI_API_KEY` and `AI_MODEL` empty. The assistant then returns `ai_not_configured` and no content leaves the server.

## Operational checklist

- [ ] Provider terms reviewed and accepted
- [ ] `AI_API_KEY` stored in a secret manager, not in the repository
- [ ] Consent flow enabled and understood by users
- [ ] Content classification documented for the deployment
- [ ] Logging verified not to contain prompt bodies
- [ ] Data retention of the provider understood

Implementation: `apps/api/app/services/ai.py` and `apps/api/app/routers/ai.py`.
