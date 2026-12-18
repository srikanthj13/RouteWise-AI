from typing import Any

from app.db.errors import DesktopStorageNotConfiguredError


class RouteCacheRepository:
    """Stores profile-scoped route search caches strictly inside the active SQLCipher vault."""

    async def get(self, key: str) -> dict[str, Any] | None:
        from app.db.vault_context import get_active_vault_manager

        vault = get_active_vault_manager()
        if vault is None or not vault.is_unlocked:
            raise DesktopStorageNotConfiguredError(
                "Desktop encrypted vault is locked or uninitialized; cache read denied."
            )
        return await vault.get_route_cache(key)

    async def upsert(self, key: str, payload: dict[str, Any]) -> None:
        from app.db.vault_context import get_active_vault_manager

        vault = get_active_vault_manager()
        if vault is None or not vault.is_unlocked:
            raise DesktopStorageNotConfiguredError(
                "Desktop encrypted vault is locked or uninitialized; cache write denied."
            )
        await vault.upsert_route_cache(key, payload)
