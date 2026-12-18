from __future__ import annotations

import asyncio
import os
import re
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

PROFILE_ID_RE = re.compile(r"^prof_[0-9a-f]{16}$")

_ACCENT_PALETTE = (
    "#0f766e",
    "#1d4ed8",
    "#7c3aed",
    "#b45309",
    "#be123c",
    "#0369a1",
)

_APP_META_DDL = """
CREATE TABLE IF NOT EXISTS schema_migrations (
    version     INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    applied_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profiles (
    id               TEXT PRIMARY KEY,
    display_name     TEXT NOT NULL,
    initials         TEXT NOT NULL,
    accent_color     TEXT NOT NULL,
    created_at       TEXT NOT NULL,
    last_unlocked_at TEXT,
    vault_version    INTEGER NOT NULL DEFAULT 1
);
"""


def validate_profile_id(profile_id: str) -> str:
    """Strictly validates lower-case hex profile identifiers to prevent path traversal."""
    if not isinstance(profile_id, str) or not PROFILE_ID_RE.fullmatch(profile_id):
        raise ValueError("Invalid profile_id format")
    return profile_id


def derive_initials(display_name: str) -> str:
    parts = [part for part in display_name.strip().split() if part]
    if len(parts) >= 2:
        return (parts[0][0] + parts[1][0]).upper()
    if parts:
        return parts[0][:2].upper()
    return "PR"


def derive_accent_color(profile_id: str) -> str:
    seed = int(profile_id.removeprefix("prof_")[:8], 16)
    return _ACCENT_PALETTE[seed % len(_ACCENT_PALETTE)]


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def set_private_dir_mode(path: Path) -> None:
    if os.name == "posix" and path.exists():
        os.chmod(path, 0o700)


def set_private_file_mode(path: Path) -> None:
    if os.name == "posix" and path.exists():
        os.chmod(path, 0o600)


class SharedAppRegistry:
    """
    Single-thread worker managing shared unencrypted `app_meta.db`.
    Stores strictly minimal profile-picker display metadata—never secrets,
    salts, avatars, emails, trips, itineraries, or search queries.
    """

    def __init__(self, shared_dir: str | Path) -> None:
        self.shared_dir = Path(shared_dir)
        self.db_path = self.shared_dir / "app_meta.db"
        self._executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="sqlite-app-meta")
        self._conn: sqlite3.Connection | None = None

    def _ensure_conn(self) -> sqlite3.Connection:
        if self._conn is not None:
            return self._conn

        self.shared_dir.mkdir(parents=True, exist_ok=True)
        set_private_dir_mode(self.shared_dir)

        conn = sqlite3.connect(str(self.db_path), timeout=5.0, check_same_thread=True)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.execute("PRAGMA synchronous = NORMAL;")
        conn.execute("PRAGMA busy_timeout = 5000;")
        conn.executescript(_APP_META_DDL)
        conn.execute(
            "INSERT OR IGNORE INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)",
            (1, "initial_app_meta_registry", _utc_now_iso()),
        )
        conn.commit()

        set_private_file_mode(self.db_path)
        for suffix in ("-wal", "-shm"):
            sidecar = Path(f"{self.db_path}{suffix}")
            if sidecar.exists():
                set_private_file_mode(sidecar)

        self._conn = conn
        return conn

    def initialize_sync(self) -> None:
        self._executor.submit(self._ensure_conn).result()

    async def initialize(self) -> None:
        loop = asyncio.get_running_loop()
        await loop.run_in_executor(self._executor, self._ensure_conn)

    def _profile_name_exists_sync(self, display_name: str) -> bool:
        cleaned_name = display_name.strip()
        if not cleaned_name:
            return False
        conn = self._ensure_conn()
        row = conn.execute(
            "SELECT 1 FROM profiles WHERE LOWER(TRIM(display_name)) = LOWER(?) LIMIT 1",
            (cleaned_name,),
        ).fetchone()
        return row is not None

    def profile_name_exists_sync(self, display_name: str) -> bool:
        return self._executor.submit(self._profile_name_exists_sync, display_name).result()

    def _register_profile_sync(
        self,
        profile_id: str,
        display_name: str,
        initials: str,
        accent_color: str,
        vault_version: int = 1,
    ) -> dict[str, Any]:
        validate_profile_id(profile_id)
        cleaned_name = display_name.strip()
        if not cleaned_name or len(cleaned_name) > 64:
            raise ValueError("display_name must be 1..=64 characters")

        created_at = _utc_now_iso()
        conn = self._ensure_conn()
        existing_name = conn.execute(
            "SELECT id FROM profiles WHERE LOWER(TRIM(display_name)) = LOWER(?) LIMIT 1",
            (cleaned_name,),
        ).fetchone()
        if existing_name is not None:
            raise ValueError("A local profile with this name already exists")

        with conn:
            conn.execute(
                """
                INSERT INTO profiles (
                    id, display_name, initials, accent_color,
                    created_at, last_unlocked_at, vault_version
                ) VALUES (?, ?, ?, ?, ?, NULL, ?)
                """,
                (profile_id, cleaned_name, initials, accent_color, created_at, vault_version),
            )
        return {
            "id": profile_id,
            "display_name": cleaned_name,
            "initials": initials,
            "accent_color": accent_color,
            "created_at": created_at,
            "last_unlocked_at": None,
            "vault_version": vault_version,
        }

    def register_profile_sync(
        self,
        profile_id: str,
        display_name: str,
        initials: str | None = None,
        accent_color: str | None = None,
        vault_version: int = 1,
    ) -> dict[str, Any]:
        resolved_initials = (initials or "").strip() or derive_initials(display_name)
        resolved_color = (accent_color or "").strip() or derive_accent_color(profile_id)
        return self._executor.submit(
            self._register_profile_sync,
            profile_id,
            display_name,
            resolved_initials,
            resolved_color,
            vault_version,
        ).result()

    def _touch_last_unlocked_sync(self, profile_id: str) -> None:
        validate_profile_id(profile_id)
        conn = self._ensure_conn()
        now = _utc_now_iso()
        with conn:
            conn.execute(
                "UPDATE profiles SET last_unlocked_at = ? WHERE id = ?",
                (now, profile_id),
            )

    def touch_last_unlocked_sync(self, profile_id: str) -> None:
        self._executor.submit(self._touch_last_unlocked_sync, profile_id).result()

    def _list_profiles_sync(self) -> list[dict[str, Any]]:
        conn = self._ensure_conn()
        rows = conn.execute(
            """
            SELECT id, display_name, initials, accent_color,
                   created_at, last_unlocked_at, vault_version
            FROM profiles
            ORDER BY COALESCE(last_unlocked_at, created_at) DESC
            """
        ).fetchall()
        return [dict(row) for row in rows]

    def list_profiles_sync(self) -> list[dict[str, Any]]:
        return self._executor.submit(self._list_profiles_sync).result()

    def _get_profile_sync(self, profile_id: str) -> dict[str, Any] | None:
        validate_profile_id(profile_id)
        conn = self._ensure_conn()
        row = conn.execute(
            """
            SELECT id, display_name, initials, accent_color,
                   created_at, last_unlocked_at, vault_version
            FROM profiles WHERE id = ?
            """,
            (profile_id,),
        ).fetchone()
        return dict(row) if row is not None else None

    def get_profile_sync(self, profile_id: str) -> dict[str, Any] | None:
        return self._executor.submit(self._get_profile_sync, profile_id).result()

    def _update_profile_display_sync(
        self,
        profile_id: str,
        display_name: str,
        initials: str | None = None,
    ) -> dict[str, Any]:
        validate_profile_id(profile_id)
        cleaned_name = display_name.strip()
        if not cleaned_name or len(cleaned_name) > 64:
            raise ValueError("display_name must be 1..=64 characters")

        conn = self._ensure_conn()
        existing = conn.execute(
            "SELECT id, accent_color, created_at, last_unlocked_at, vault_version FROM profiles WHERE id = ?",
            (profile_id,),
        ).fetchone()
        if existing is None:
            raise ValueError("Profile not found")

        conflict = conn.execute(
            "SELECT id FROM profiles WHERE LOWER(TRIM(display_name)) = LOWER(?) AND id != ? LIMIT 1",
            (cleaned_name, profile_id),
        ).fetchone()
        if conflict is not None:
            raise ValueError("A local profile with this name already exists")

        resolved_initials = (initials or "").strip() or derive_initials(cleaned_name)
        with conn:
            conn.execute(
                "UPDATE profiles SET display_name = ?, initials = ? WHERE id = ?",
                (cleaned_name, resolved_initials, profile_id),
            )
        return {
            "id": profile_id,
            "display_name": cleaned_name,
            "initials": resolved_initials,
            "accent_color": existing["accent_color"],
            "created_at": existing["created_at"],
            "last_unlocked_at": existing["last_unlocked_at"],
            "vault_version": existing["vault_version"],
        }

    def update_profile_display_sync(
        self,
        profile_id: str,
        display_name: str,
        initials: str | None = None,
    ) -> dict[str, Any]:
        return self._executor.submit(
            self._update_profile_display_sync,
            profile_id,
            display_name,
            initials,
        ).result()

    def _delete_profile_sync(self, profile_id: str) -> bool:
        validate_profile_id(profile_id)
        conn = self._ensure_conn()
        with conn:
            cur = conn.execute("DELETE FROM profiles WHERE id = ?", (profile_id,))
        return cur.rowcount > 0

    def delete_profile_sync(self, profile_id: str) -> bool:
        return self._executor.submit(self._delete_profile_sync, profile_id).result()

    def _close_sync(self) -> None:
        if self._conn is not None:
            try:
                self._conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            except Exception:
                pass
            self._conn.close()
            self._conn = None

    def close_sync(self) -> None:
        try:
            self._executor.submit(self._close_sync).result(timeout=3.0)
        finally:
            self._executor.shutdown(wait=True)
