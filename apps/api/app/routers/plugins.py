from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_csrf
from app.models import Plugin, User
from app.schemas import PluginInstallInput
from app.serialization import serialize
from app.services.plugins import get_registry_plugin, list_registry

router = APIRouter(prefix="/plugins", tags=["plugins"])


@router.get("")
def list_plugins(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, Any]:
    installed = db.scalars(select(Plugin).where(Plugin.user_id == user.id)).all()
    installed_by_key = {plugin.plugin_key: plugin for plugin in installed}
    items = []
    for manifest in list_registry():
        plugin = installed_by_key.get(manifest["key"])
        items.append(
            {
                **manifest,
                "installed": plugin is not None,
                "enabled": plugin.enabled if plugin else False,
                "installation_id": plugin.id if plugin else None,
            }
        )
    return {
        "items": items,
        "count": len(items),
        "execution_policy": "Registry plugins never execute untrusted code in the API process.",
    }


@router.post("", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_csrf)])
def install_plugin(
    payload: PluginInstallInput,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    registry_plugin = get_registry_plugin(payload.plugin_key)
    if not registry_plugin:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "code": "plugin_not_found",
                "message": "Plugin is not in the approved registry.",
            },
        )
    if payload.version != registry_plugin["version"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "code": "plugin_version_mismatch",
                "message": "Plugin version is not available.",
            },
        )
    plugin = db.scalar(
        select(Plugin).where(Plugin.user_id == user.id, Plugin.plugin_key == payload.plugin_key)
    )
    if not plugin:
        plugin = Plugin(
            user_id=user.id,
            plugin_key=payload.plugin_key,
            version=payload.version,
            manifest=registry_plugin["manifest"],
            permissions=registry_plugin["permissions"],
        )
        db.add(plugin)
        db.commit()
    return {"plugin": serialize(plugin)}


@router.delete("/{plugin_key}", dependencies=[Depends(require_csrf)])
def remove_plugin(
    plugin_key: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> dict[str, str]:
    plugin = db.scalar(
        select(Plugin).where(Plugin.user_id == user.id, Plugin.plugin_key == plugin_key)
    )
    if plugin:
        db.delete(plugin)
        db.commit()
    return {"status": "removed"}
