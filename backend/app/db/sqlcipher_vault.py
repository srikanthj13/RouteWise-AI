from __future__ import annotations

import asyncio
import gc
import json
import os
import re
import shutil
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.db.sqlite_app import (
    SharedAppRegistry,
    set_private_dir_mode,
    set_private_file_mode,
    validate_profile_id,
)

# Enforce genuine SQLCipher native binding with zero fallback to stdlib sqlite3.
from sqlcipher3 import dbapi2 as sqlcipher  # noqa: E402

_HEX_KEY_RE = re.compile(r"^[0-9a-fA-F]{64}$")

_VAULT_DDL = """
CREATE TABLE IF NOT EXISTS schema_migrations (
    version     INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    applied_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vault_security_state (
    id          INTEGER PRIMARY KEY CHECK (id = 1),
    profile_id  TEXT NOT NULL,
    vault_epoch INTEGER NOT NULL,
    updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profile_owner (
    id               TEXT PRIMARY KEY,
    display_name     TEXT NOT NULL,
    first_name       TEXT,
    last_name        TEXT,
    email            TEXT,
    avatar_id        TEXT,
    preferences_json TEXT NOT NULL DEFAULT '{}',
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS saved_trips (
    id           TEXT PRIMARY KEY,
    saved_at     TEXT NOT NULL,
    trip_type    TEXT,
    title        TEXT,
    source       TEXT,
    destination  TEXT,
    mode         TEXT,
    dedup_hash   TEXT NOT NULL UNIQUE,
    payload_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_saved_trips_saved_at ON saved_trips(saved_at DESC);

CREATE TABLE IF NOT EXISTS saved_itineraries (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    source           TEXT NOT NULL,
    destination      TEXT NOT NULL,
    days             INTEGER NOT NULL,
    route_id         TEXT,
    traveler_profile TEXT,
    payload_json     TEXT NOT NULL,
    created_at       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_saved_itineraries_created
    ON saved_itineraries(created_at DESC);

CREATE TABLE IF NOT EXISTS route_cache (
    key          TEXT PRIMARY KEY,
    payload_json TEXT NOT NULL,
    updated_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_route_cache_updated_at ON route_cache(updated_at);
"""


class VaultOperationError(Exception):
    """Structured error carrying stable protocol code and redacted user-safe message."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _scrub_bytearray(buf: bytearray | None) -> None:
    if buf is None:
        return
    for i in range(len(buf)):
        buf[i] = 0


def _validate_k_db_hex(k_db_hex: str) -> bytearray:
    if not isinstance(k_db_hex, str):
        raise VaultOperationError("ERR_INVALID_KEY_FORMAT", "Database key must be a 64-char hex string")
    cleaned = k_db_hex.strip()
    if not _HEX_KEY_RE.fullmatch(cleaned):
        raise VaultOperationError("ERR_INVALID_KEY_FORMAT", "Database key must be 64 hexadecimal characters")
    return bytearray(cleaned.lower(), "ascii")


def _fsync_dir_best_effort(directory: Path) -> None:
    if os.name != "posix":
        return
    try:
        fd = os.open(str(directory), os.O_RDONLY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
    except OSError:
        pass


def recover_incomplete_vault_staging(profiles_dir: Path) -> int:
    """
    Removes incomplete `profiles/.staging/*` artifacts left behind by an abrupt
    crash during vault creation without modifying existing complete profiles.
    """
    staging_root = profiles_dir / ".staging"
    if not staging_root.exists():
        return 0
    removed = 0
    for child in staging_root.iterdir():
        try:
            if child.is_dir():
                shutil.rmtree(child, ignore_errors=True)
            else:
                child.unlink(missing_ok=True)
            removed += 1
        except OSError:
            pass
    return removed


def _apply_sqlcipher_key_and_verify(
    conn: Any,
    key_bytes: bytearray,
    *,
    is_new_db: bool,
) -> dict[str, str]:
    """
    Executes SQLCipher raw key + security PRAGMAs and proves SQLCipher 4.x encryption is active.
    Never falls back to unencrypted SQLite.
    """
    hex_str = key_bytes.decode("ascii")
    conn.execute(f"PRAGMA key = \"x'{hex_str}'\";")
    del hex_str

    cipher_row = conn.execute("PRAGMA cipher_version;").fetchone()
    cipher_version = str(cipher_row[0]) if cipher_row and cipher_row[0] else ""
    if not cipher_version.startswith("4."):
        raise VaultOperationError(
            "ERR_CIPHER_UNAVAILABLE",
            "SQLCipher 4.x runtime cipher verification failed",
        )

    provider_row = conn.execute("PRAGMA cipher_provider;").fetchone()
    cipher_provider = str(provider_row[0]) if provider_row and provider_row[0] else ""
    if not cipher_provider:
        raise VaultOperationError(
            "ERR_CIPHER_UNAVAILABLE",
            "SQLCipher crypto provider verification failed",
        )

    conn.execute("PRAGMA cipher_page_size = 4096;")
    conn.execute("PRAGMA cipher_hmac_algorithm = HMAC_SHA512;")
    conn.execute("PRAGMA cipher_memory_security = ON;")
    conn.execute("PRAGMA temp_store = MEMORY;")
    conn.execute("PRAGMA secure_delete = ON;")
    if is_new_db:
        conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    conn.execute("PRAGMA busy_timeout = 5000;")

    return {
        "cipher_version": cipher_version,
        "cipher_provider": cipher_provider,
    }


def _restrict_db_file_modes(db_path: Path) -> None:
    set_private_file_mode(db_path)
    for suffix in ("-wal", "-shm", "-journal"):
        aux = Path(f"{db_path}{suffix}")
        if aux.exists():
            set_private_file_mode(aux)


class SqlCipherVaultManager:
    """
    Dedicated single-thread worker managing per-profile SQLCipher encrypted databases.
    Enforces single-active-profile isolation, runtime cipher verification,
    PRAGMA integrity_check on unlock, profile/epoch cross-checks, and crash-safe staging.
    """

    def __init__(self, profiles_dir: str | Path, registry: SharedAppRegistry) -> None:
        self.profiles_dir = Path(profiles_dir)
        self.registry = registry
        self._executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="sqlcipher-vault")
        self._active_conn: Any | None = None
        self._active_profile_id: str | None = None
        self._active_cipher_info: dict[str, str] | None = None
        self._closing = False
        self._state_lock = threading.Lock()

        self.profiles_dir.mkdir(parents=True, exist_ok=True)
        set_private_dir_mode(self.profiles_dir)
        recover_incomplete_vault_staging(self.profiles_dir)

    def _safe_profile_dir(self, profile_id: str) -> Path:
        validate_profile_id(profile_id)
        candidate = (self.profiles_dir / profile_id).resolve()
        expected_parent = self.profiles_dir.resolve()
        if candidate.parent != expected_parent:
            raise VaultOperationError("ERR_INVALID_PROFILE_PATH", "Resolved profile path escapes profiles_dir")
        return candidate

    def _safe_staging_dir(self, profile_id: str) -> Path:
        validate_profile_id(profile_id)
        staging_root = self.profiles_dir / ".staging"
        staging_root.mkdir(parents=True, exist_ok=True)
        set_private_dir_mode(staging_root)
        candidate = (staging_root / profile_id).resolve()
        if candidate.parent != staging_root.resolve():
            raise VaultOperationError("ERR_INVALID_PROFILE_PATH", "Resolved staging path escapes .staging")
        return candidate

    @property
    def active_profile_id(self) -> str | None:
        with self._state_lock:
            return self._active_profile_id

    @property
    def is_unlocked(self) -> bool:
        with self._state_lock:
            return self._active_conn is not None and not self._closing

    def runtime_status(self) -> dict[str, Any]:
        with self._state_lock:
            return {
                "storage_ready": self._active_conn is not None and not self._closing,
                "active_profile_id": self._active_profile_id if not self._closing else None,
                "sqlcipher": self._active_cipher_info,
            }

    def _create_vault_sync(
        self,
        *,
        profile_id: str,
        display_name: str,
        initials: str | None,
        accent_color: str | None,
        k_db_hex: str,
        vault_epoch: int,
    ) -> dict[str, Any]:
        validate_profile_id(profile_id)
        cleaned_name = display_name.strip()
        if not cleaned_name or len(cleaned_name) > 64:
            raise VaultOperationError("ERR_INVALID_PROFILE_NAME", "display_name must be 1..=64 characters")
        if vault_epoch < 1:
            raise VaultOperationError("ERR_INVALID_VAULT_EPOCH", "vault_epoch must be >= 1")

        key_buf = _validate_k_db_hex(k_db_hex)
        final_dir = self._safe_profile_dir(profile_id)
        staging_dir = self._safe_staging_dir(profile_id)

        if final_dir.exists() or self.registry.get_profile_sync(profile_id) is not None:
            _scrub_bytearray(key_buf)
            raise VaultOperationError("ERR_PROFILE_ALREADY_EXISTS", "Profile already exists")

        meta_path = staging_dir / "vault.meta.json"
        if not meta_path.is_file():
            _scrub_bytearray(key_buf)
            raise VaultOperationError(
                "ERR_STAGED_META_MISSING",
                "Staged vault.meta.json must be written before initializing encrypted database",
            )

        set_private_dir_mode(staging_dir)
        set_private_file_mode(meta_path)
        avatars_dir = staging_dir / "avatars"
        avatars_dir.mkdir(parents=True, exist_ok=True)
        set_private_dir_mode(avatars_dir)

        staged_db = staging_dir / "profile.db"
        conn = None
        moved_final = False
        try:
            conn = sqlcipher.connect(str(staged_db), timeout=5.0, check_same_thread=True)
            cipher_info = _apply_sqlcipher_key_and_verify(conn, key_buf, is_new_db=True)

            now = _utc_now_iso()
            with conn:
                conn.executescript(_VAULT_DDL)
                conn.execute(
                    "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
                    (1, "initial_encrypted_vault", now),
                )
                conn.execute(
                    "INSERT INTO vault_security_state (id, profile_id, vault_epoch, updated_at) VALUES (1, ?, ?, ?)",
                    (profile_id, vault_epoch, now),
                )
                conn.execute(
                    """
                    INSERT INTO profile_owner (
                        id, display_name, first_name, last_name, email,
                        avatar_id, preferences_json, created_at, updated_at
                    ) VALUES (?, ?, NULL, NULL, NULL, NULL, '{}', ?, ?)
                    """,
                    (profile_id, cleaned_name, now, now),
                )

            integrity_rows = conn.execute("PRAGMA integrity_check;").fetchall()
            if integrity_rows != [("ok",)]:
                raise VaultOperationError(
                    "ERR_VAULT_INTEGRITY_FAILED",
                    "Newly created encrypted vault failed integrity check",
                )

            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            conn.commit()
            conn.close()
            conn = None
            _restrict_db_file_modes(staged_db)

            os.replace(str(staging_dir), str(final_dir))
            moved_final = True
            _fsync_dir_best_effort(self.profiles_dir)
            set_private_dir_mode(final_dir)

            self.registry.register_profile_sync(
                profile_id=profile_id,
                display_name=cleaned_name,
                initials=initials,
                accent_color=accent_color,
                vault_version=1,
            )

            return {
                "profile_id": profile_id,
                "vault_epoch": vault_epoch,
                "cipher_version": cipher_info["cipher_version"],
            }
        except VaultOperationError:
            if conn is not None:
                try:
                    conn.close()
                except Exception:
                    pass
            if moved_final and final_dir.exists() and self.registry.get_profile_sync(profile_id) is None:
                shutil.rmtree(final_dir, ignore_errors=True)
            raise
        except Exception as exc:
            if conn is not None:
                try:
                    conn.close()
                except Exception:
                    pass
            if moved_final and final_dir.exists() and self.registry.get_profile_sync(profile_id) is None:
                shutil.rmtree(final_dir, ignore_errors=True)
            raise VaultOperationError(
                "ERR_CREATE_VAULT_FAILED",
                f"Failed initializing encrypted vault: {type(exc).__name__}",
            ) from exc
        finally:
            _scrub_bytearray(key_buf)
            gc.collect()

    def create_vault_sync(
        self,
        *,
        profile_id: str,
        display_name: str,
        k_db_hex: str,
        vault_epoch: int = 1,
        initials: str | None = None,
        accent_color: str | None = None,
    ) -> dict[str, Any]:
        return self._executor.submit(
            self._create_vault_sync,
            profile_id=profile_id,
            display_name=display_name,
            initials=initials,
            accent_color=accent_color,
            k_db_hex=k_db_hex,
            vault_epoch=vault_epoch,
        ).result()

    def _unlock_vault_sync(
        self,
        *,
        profile_id: str,
        k_db_hex: str,
        expected_max_db_epoch: int,
    ) -> dict[str, Any]:
        with self._state_lock:
            if self._active_conn is not None:
                raise VaultOperationError(
                    "ERR_VAULT_ALREADY_OPEN",
                    "Another profile vault is currently unlocked; lock it before switching",
                )

        profile_dir = self._safe_profile_dir(profile_id)
        db_path = profile_dir / "profile.db"
        meta_path = profile_dir / "vault.meta.json"
        if not db_path.is_file() or not meta_path.is_file():
            raise VaultOperationError("ERR_VAULT_MISSING", "Encrypted profile database or metadata not found")

        if self.registry.get_profile_sync(profile_id) is None:
            raise VaultOperationError("ERR_REGISTRY_MISMATCH", "Profile missing from app_meta registry")

        key_buf = _validate_k_db_hex(k_db_hex)
        conn = None
        try:
            conn = sqlcipher.connect(str(db_path), timeout=5.0, check_same_thread=True)
            try:
                cipher_info = _apply_sqlcipher_key_and_verify(conn, key_buf, is_new_db=False)
                integrity_rows = conn.execute("PRAGMA integrity_check;").fetchall()
            except sqlcipher.DatabaseError as exc:
                raise VaultOperationError(
                    "ERR_CIPHER_OPEN_FAILED",
                    "Failed opening encrypted profile database (wrong key or tampered ciphertext)",
                ) from exc

            if integrity_rows != [("ok",)]:
                raise VaultOperationError(
                    "ERR_VAULT_INTEGRITY_FAILED",
                    "Encrypted database integrity check failed",
                )

            sec_row = conn.execute(
                "SELECT profile_id, vault_epoch FROM vault_security_state WHERE id = 1"
            ).fetchone()
            if sec_row is None:
                raise VaultOperationError("ERR_VAULT_CORRUPTED", "Missing vault_security_state record")

            db_profile_id = str(sec_row[0])
            db_epoch = int(sec_row[1])
            if db_profile_id != profile_id:
                raise VaultOperationError(
                    "ERR_PROFILE_SWAP_DETECTED",
                    "Encrypted database profile_id does not match requested profile",
                )

            owner_row = conn.execute(
                "SELECT id FROM profile_owner WHERE id = ?", (profile_id,)
            ).fetchone()
            if owner_row is None or str(owner_row[0]) != profile_id:
                raise VaultOperationError(
                    "ERR_PROFILE_SWAP_DETECTED",
                    "Encrypted owner record does not match requested profile",
                )

            if db_epoch > expected_max_db_epoch:
                raise VaultOperationError(
                    "ERR_SPLIT_EPOCH_MISMATCH",
                    "Metadata epoch is older than database vault_epoch (split-file rollback detected)",
                )

            _restrict_db_file_modes(db_path)
            self.registry.touch_last_unlocked_sync(profile_id)

            with self._state_lock:
                self._active_conn = conn
                self._active_profile_id = profile_id
                self._active_cipher_info = cipher_info
                self._closing = False
            conn = None

            return {
                "profile_id": profile_id,
                "db_epoch": db_epoch,
                "cipher_version": cipher_info["cipher_version"],
            }
        except VaultOperationError:
            raise
        except Exception as exc:
            raise VaultOperationError(
                "ERR_CIPHER_OPEN_FAILED",
                f"Failed unlocking profile database: {type(exc).__name__}",
            ) from exc
        finally:
            if conn is not None:
                try:
                    conn.close()
                except Exception:
                    pass
            _scrub_bytearray(key_buf)
            gc.collect()

    def unlock_vault_sync(
        self,
        *,
        profile_id: str,
        k_db_hex: str,
        expected_max_db_epoch: int,
    ) -> dict[str, Any]:
        return self._executor.submit(
            self._unlock_vault_sync,
            profile_id=profile_id,
            k_db_hex=k_db_hex,
            expected_max_db_epoch=expected_max_db_epoch,
        ).result()

    def _lock_vault_sync(self, profile_id: str | None = None) -> str | None:
        with self._state_lock:
            if self._active_conn is None:
                if profile_id is not None:
                    validate_profile_id(profile_id)
                return None
            if profile_id is not None and self._active_profile_id != profile_id:
                raise VaultOperationError(
                    "ERR_PROFILE_NOT_ACTIVE",
                    "Requested lock_vault profile_id is not the active unlocked profile",
                )
            self._closing = True
            conn = self._active_conn
            locked_id = self._active_profile_id
            self._active_conn = None
            self._active_profile_id = None
            self._active_cipher_info = None

        try:
            try:
                conn.rollback()
            except Exception:
                pass
            try:
                conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            except Exception:
                pass
            conn.close()
        finally:
            with self._state_lock:
                self._closing = False
            gc.collect()

        return locked_id

    def lock_vault_sync(self, profile_id: str | None = None) -> str | None:
        return self._executor.submit(self._lock_vault_sync, profile_id).result()

    def _require_unlocked_conn(self) -> Any:
        with self._state_lock:
            if self._closing or self._active_conn is None:
                raise VaultOperationError("ERR_VAULT_LOCKED", "No profile vault is currently unlocked")
            return self._active_conn

    def _get_route_cache_sync(self, key: str) -> dict[str, Any] | None:
        conn = self._require_unlocked_conn()
        row = conn.execute(
            "SELECT payload_json, updated_at FROM route_cache WHERE key = ?",
            (key,),
        ).fetchone()
        if row is None:
            return None
        return {"key": key, "payload": json.loads(row[0]), "updated_at": row[1]}

    async def get_route_cache(self, key: str) -> dict[str, Any] | None:
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self._executor, self._get_route_cache_sync, key)

    def _upsert_route_cache_sync(self, key: str, payload: dict[str, Any]) -> None:
        conn = self._require_unlocked_conn()
        now = _utc_now_iso()
        serialized = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
        with conn:
            conn.execute(
                """
                INSERT INTO route_cache (key, payload_json, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(key) DO UPDATE SET
                    payload_json = excluded.payload_json,
                    updated_at = excluded.updated_at
                """,
                (key, serialized, now),
            )

    async def upsert_route_cache(self, key: str, payload: dict[str, Any]) -> None:
        loop = asyncio.get_running_loop()
        await loop.run_in_executor(self._executor, self._upsert_route_cache_sync, key, payload)

    def _insert_itinerary_sync(self, itinerary: dict[str, Any]) -> dict[str, Any]:
        conn = self._require_unlocked_conn()
        now = _utc_now_iso()
        document = {**itinerary, "created_at": now}
        payload_json = json.dumps(document.get("payload", {}), separators=(",", ":"), ensure_ascii=False)
        with conn:
            conn.execute(
                """
                INSERT INTO saved_itineraries (
                    source, destination, days, route_id, traveler_profile, payload_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(document.get("source", "")),
                    str(document.get("destination", "")),
                    int(document.get("days", 1)),
                    document.get("route_id"),
                    document.get("traveler_profile"),
                    payload_json,
                    now,
                ),
            )
        return document

    async def insert_itinerary(self, itinerary: dict[str, Any]) -> dict[str, Any]:
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self._executor, self._insert_itinerary_sync, itinerary)

    def _list_saved_itineraries_sync(self) -> list[dict[str, Any]]:
        conn = self._require_unlocked_conn()
        rows = conn.execute(
            "SELECT source, destination, days, route_id, payload_json, created_at FROM saved_itineraries ORDER BY id DESC"
        ).fetchall()
        return [
            {
                "source": r[0],
                "destination": r[1],
                "days": r[2],
                "route_id": r[3],
                "payload": json.loads(r[4]),
                "created_at": r[5],
            }
            for r in rows
        ]

    async def list_saved_itineraries(self) -> list[dict[str, Any]]:
        loop = asyncio.get_running_loop()
        return await loop.run_in_executor(self._executor, self._list_saved_itineraries_sync)

    def close_sync(self) -> None:
        try:
            self._executor.submit(self._lock_vault_sync, None).result(timeout=3.0)
        except Exception:
            pass
        finally:
            self._executor.shutdown(wait=True)
