from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.db.sqlcipher_vault import SqlCipherVaultManager

_ACTIVE_VAULT_MANAGER: SqlCipherVaultManager | None = None


def set_active_vault_manager(manager: SqlCipherVaultManager | None) -> None:
    global _ACTIVE_VAULT_MANAGER
    _ACTIVE_VAULT_MANAGER = manager


def get_active_vault_manager() -> SqlCipherVaultManager | None:
    return _ACTIVE_VAULT_MANAGER
