from __future__ import annotations

from typing import Any

BUILTIN_PLUGINS: list[dict[str, Any]] = [
    {
        "key": "readiness-score",
        "name": "Readiness Score",
        "version": "1.0.0",
        "description": "Adds a transparent readiness checklist to repository health reports.",
        "author": "RepoPilot",
        "permissions": ["repository:read", "analytics:read"],
        "manifest": {
            "key": "readiness-score",
            "api_version": "v1",
            "type": "repository-check",
            "entrypoint": "builtin://readiness-score",
        },
    },
    {
        "key": "activity-summary",
        "name": "Activity Summary",
        "version": "1.0.0",
        "description": "Adds a compact activity summary panel to repository analytics.",
        "author": "RepoPilot",
        "permissions": ["repository:read", "analytics:read"],
        "manifest": {
            "key": "activity-summary",
            "api_version": "v1",
            "type": "analytics-panel",
            "entrypoint": "builtin://activity-summary",
        },
    },
]


def list_registry() -> list[dict[str, Any]]:
    return [dict(item) for item in BUILTIN_PLUGINS]


def get_registry_plugin(plugin_key: str) -> dict[str, Any] | None:
    return next((dict(item) for item in BUILTIN_PLUGINS if item["key"] == plugin_key), None)
