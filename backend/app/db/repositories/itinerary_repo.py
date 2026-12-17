from datetime import datetime
from typing import Any

from app.core.config import settings
from app.db.errors import DesktopStorageNotConfiguredError

_memory_store: list[dict[str, Any]] = []


class ItineraryRepository:
    collection_name = "saved_itineraries"

    async def create(self, itinerary: dict[str, Any]) -> dict[str, Any]:
        if settings.is_desktop_mode:
            raise DesktopStorageNotConfiguredError(
                "Desktop persistent itinerary storage is not configured in this phase; in-memory fallback is disabled."
            )

        from app.db.mongodb import get_database, is_mongo_enabled

        document = {**itinerary, "created_at": datetime.utcnow().isoformat()}
        if is_mongo_enabled():
            db = get_database()
            await db[self.collection_name].insert_one(document)
            return document
        _memory_store.append(document)
        return document
