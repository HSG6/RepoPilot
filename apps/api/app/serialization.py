from __future__ import annotations

from datetime import date, datetime
from enum import Enum
from typing import Any
from uuid import UUID

from sqlalchemy import inspect
from sqlalchemy.orm import DeclarativeBase


def serialize(value: Any) -> Any:
    """Convert persistence objects and common scalar types into JSON-safe values."""
    if value is None or isinstance(value, str | int | float | bool):
        return value
    if isinstance(value, datetime | date):
        return value.isoformat()
    if isinstance(value, UUID):
        return str(value)
    if isinstance(value, Enum):
        return value.value
    if isinstance(value, dict):
        return {str(key): serialize(item) for key, item in value.items()}
    if isinstance(value, list | tuple | set):
        return [serialize(item) for item in value]
    if isinstance(value, DeclarativeBase):
        return {
            column.key: serialize(getattr(value, column.key))
            for column in inspect(value).mapper.column_attrs
        }
    return value
