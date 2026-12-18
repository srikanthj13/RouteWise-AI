from typing import Any

from app.db.errors import DesktopStorageNotConfiguredError


class ItineraryRepository:
    """Persists generated itineraries strictly inside the active encrypted profile vault."""

    async def create(self, itinerary: dict[str, Any]) -> dict[str, Any]:
        from app.db.vault_context import get_active_vault_manager

        vault = get_active_vault_manager()
        if vault is None or not vault.is_unlocked:
            raise DesktopStorageNotConfiguredError(
                "Desktop encrypted vault is locked or uninitialized; storage access denied."
            )
        return await vault.insert_itinerary(itinerary)
