from datetime import datetime
from typing import Any

from app.core.config import settings
from app.db.errors import DesktopStorageNotConfiguredError

_memory_cache: dict[str, dict[str, Any]] = {}


class RouteCacheRepository:
    collection_name = "route_cache"

    async def get(self, key: str) -> dict[str, Any] | None:
        if settings.is_desktop_mode:
            raise DesktopStorageNotConfiguredError(
                "Desktop persistent route cache storage is not configured in this phase; in-memory fallback is disabled."
            )

        from app.db.mongodb import get_database, is_mongo_enabled

        if is_mongo_enabled():
            db = get_database()
            return await db[self.collection_name].find_one({"key": key}, {"_id": 0})
        return _memory_cache.get(key)

    async def upsert(self, key: str, payload: dict[str, Any]) -> None:
        if settings.is_desktop_mode:
            raise DesktopStorageNotConfiguredError(
                "Desktop persistent route cache storage is not configured in this phase; in-memory fallback is disabled."
            )

        from app.db.mongodb import get_database, is_mongo_enabled

        document = {"key": key, "payload": payload, "updated_at": datetime.utcnow().isoformat()}
        if is_mongo_enabled():
            db = get_database()
            await db[self.collection_name].update_one({"key": key}, {"$set": document}, upsert=True)
            return
        _memory_cache[key] = document
