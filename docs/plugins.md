# Plugin Registry

RepoPilot's plugin system is **declarative**. A plugin is a validated metadata manifest that describes what an integration is and which read-only capabilities it exposes.

## Non-negotiable rule

**No third-party code is imported, evaluated, or executed inside the API process.**

The registry does not load Python modules, JavaScript bundles, shell commands, or arbitrary templates. A plugin cannot open a socket, read a secret, or modify a repository. This keeps the trust boundary of the API process small and makes the registry safe to expose to contributors.

## Manifest shape

```json
{
  "key": "linear-issues",
  "name": "Linear Issue Sync",
  "description": "Links tracked GitHub issues to Linear work items.",
  "version": "1.0.0",
  "author": "Example Org",
  "homepage": "https://example.com/linear-issues",
  "capabilities": ["issues:read", "metadata:write"],
  "config_schema": {
    "team_id": { "type": "string", "required": true }
  }
}
```

| Field | Required | Rules |
| --- | --- | --- |
| `key` | Yes | Lowercase letters, digits, `-`, `_`; 2–64 characters |
| `name` | Yes | 2–100 characters |
| `description` | Yes | Up to 500 characters |
| `version` | Yes | Semantic version |
| `author` | Yes | Up to 120 characters |
| `homepage` | No | HTTPS URL only |
| `capabilities` | Yes | Subset of the allowed capability list |
| `config_schema` | No | Declarative field descriptions only |

### Allowed capabilities

| Capability | Meaning |
| --- | --- |
| `issues:read` | Read issue metadata through the API |
| `pulls:read` | Read pull request metadata through the API |
| `releases:read` | Read release metadata through the API |
| `metadata:write` | Store plugin configuration in RepoPilot's database |

Any other capability is rejected at validation time.

## Installation flow

1. An authenticated user opens **Plugins**.
2. The user submits a manifest.
3. The API validates the manifest against the schema above.
4. The API stores the manifest and the installation as metadata associated with the user.
5. The plugin appears in the registry with its declared capabilities.

Removing a plugin deletes the installation record and its stored configuration.

## Storage

Plugin metadata is stored in the database with foreign keys to the installing user. Configuration values are treated as deployment data; do not place secrets in a manifest or in plugin configuration. Use environment variables or a secret manager.

## Contributing a plugin

1. Open an issue describing the integration and the read-only capabilities it needs.
2. Keep the implementation outside the API process (a separate service, a GitHub Action, or a CLI).
3. Submit a declarative manifest for the registry.
4. The manifest must not request capabilities beyond the table above.

## Current limitations

- The registry is metadata only. No runtime protocol currently lets an external service pull data; the plugin record documents intended integrations.
- Plugin configuration is not encrypted at rest. Do not store credentials there.
- There is no marketplace, signing, or update channel yet. Installations are local to the account.

The validation and storage implementation lives in `apps/api/app/services/plugins.py` and `apps/api/app/routers/plugins.py`.
