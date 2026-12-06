# Privacy Policy

_Last updated: 6 December 2026_

RepoPilot is open-source software. This policy describes the behavior of the current application and a typical self-hosted deployment. The operator of a hosted instance may add its own logging, retention, backup, and support practices and should disclose those separately.

## Data collected

When a person connects GitHub, RepoPilot may store:

- GitHub display name, login-derived account identity, email when available, avatar URL, and account locale;
- granted OAuth scopes;
- the GitHub access token, encrypted before persistence;
- tracked repository references and local metadata;
- user settings and preferences;
- reports, workspace membership, automations, plugin installations, and notifications;
- audit events containing action, resource, time, and a truncated client address where available.

Public repository data is requested from GitHub when the user views or searches for it. It is not copied into a persistent repository store unless the user tracks the repository or creates a report containing it.

## Why data is processed

- **Authentication and authorization:** to identify the account and request only the resources its token permits.
- **Account features:** to show tracked repositories, reports, workspaces, notifications, and preferences.
- **Security:** to protect sessions, investigate abuse, and record consequential actions.
- **Requested functionality:** to generate reports, calculate health signals, and run explicitly enabled safe automations.

RepoPilot does not sell personal data.

## Cookies

Authenticated sessions use an HTTP-only cookie. A readable CSRF cookie is used only for CSRF protection. Both are scoped to the application path and use `SameSite=Lax`; HTTPS deployments mark them `Secure`.

The web interface stores the selected theme locally in browser storage. Authentication profiles and CSRF values are not persisted in browser storage.

## GitHub

GitHub controls the data returned by its API and the processing described in GitHub's own privacy documentation. Users should review the requested OAuth scopes and revoke access from their GitHub account settings when no longer needed.

## AI providers

AI processing is optional. RepoPilot's core repository, issue, pull request, report, and health features do not require an AI provider.

When AI processing is enabled:

- the selected content is sent from the server to the configured provider;
- content marked private requires explicit consent;
- the response is labeled as AI-assisted;
- provider retention and training policies apply in addition to this policy.

Do not submit confidential material unless the provider's terms and your organization's policy permit it.

## Retention and deletion

Tracked repository references, reports, workspaces, automations, notifications, preferences, and audit events remain in the database until removed by the user, an administrator, or a documented retention policy. Expired sessions become unusable, but session records are not stored in the database.

Disconnecting GitHub revokes the token when GitHub permits it, clears the locally stored token, and signs out the session. It does not automatically delete reports or other account data. A deployment administrator can delete an account and its dependent records from the database.

Backups may retain deleted data until their normal retention cycle expires.

## Service providers

A self-hosted operator may use infrastructure providers for hosting, databases, email, monitoring, backups, and AI. Their processing is governed by the operator's agreements and configuration.

## Children

RepoPilot is a developer tool and is not directed to children. Operators should not use it to collect children's personal information.

## International transfers

GitHub and configured service providers may process data outside the operator's jurisdiction. Their applicable transfer safeguards are described in their own terms.

## Changes

Material changes should be documented in `CHANGELOG.md` and, for hosted deployments, communicated to users before taking effect.

## Contact

For privacy questions in the source repository, use a private GitHub communication channel. Never include personal data in a public issue.
