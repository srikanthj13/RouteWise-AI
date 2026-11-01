from datetime import datetime
from typing import Any

from app.db.mongodb import get_database, is_mongo_enabled

_memory_store: list[dict[str, Any]] = []


class ItineraryRepository:
    collection_name = "saved_itineraries"

    async def create(self, itinerary: dict[str, Any]) -> dict[str, Any]:
        document = {**itinerary, "created_at": datetime.utcnow().isoformat()}
        if is_mongo_enabled():
            db = get_database()
            await db[self.collection_name].insert_one(document)
            return document
        _memory_store.append(document)
        return document
