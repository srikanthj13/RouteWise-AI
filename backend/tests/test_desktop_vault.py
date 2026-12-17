from __future__ import annotations

import json
import os
import secrets
from pathlib import Path

import pytest

from app.core.logging_desktop import SecretRedactionFilter
from app.db.sqlcipher_vault import (
    SqlCipherVaultManager,
    VaultOperationError,
    recover_incomplete_vault_staging,
)
from app.db.sqlite_app import SharedAppRegistry, validate_profile_id
from app.desktop_protocol import (
    ProtocolError,
    validate_create_vault_frame,
    validate_lock_vault_frame,
    validate_unlock_vault_frame,
)


def _prepare_staged_meta(profiles_dir: Path, profile_id: str) -> None:
    staging_dir = profiles_dir / ".staging" / profile_id
    staging_dir.mkdir(parents=True, exist_ok=True)
    (staging_dir / "vault.meta.json").write_text('{"schema_version":1}', encoding="utf-8")


def test_profile_id_and_vault_protocol_validation():
    assert validate_profile_id("prof_0123456789abcdef") == "prof_0123456789abcdef"
    for bad in ("", "prof_short", "prof_../escape", "PROF_0123456789ABCDEF", "prof_0123456789abcdeg"):
        with pytest.raises(ValueError):
            validate_profile_id(bad)

    key_hex = secrets.token_hex(32)
    cv = validate_create_vault_frame(
        {
            "v": 1,
            "req_id": "cv-1",
            "type": "create_vault",
            "profile_id": "prof_0123456789abcdef",
            "display_name": "Alex",
            "k_db_hex": key_hex,
            "vault_epoch": 1,
        }
    )
    assert cv["profile_id"] == "prof_0123456789abcdef"

    uv = validate_unlock_vault_frame(
        {
            "v": 1,
            "req_id": "uv-1",
            "type": "unlock_vault",
            "profile_id": "prof_0123456789abcdef",
            "k_db_hex": key_hex,
            "expected_max_db_epoch": 1,
        }
    )
    assert uv["expected_max_db_epoch"] == 1

    with pytest.raises(ProtocolError) as bad_key_exc:
        validate_unlock_vault_frame(
            {
                "v": 1,
                "req_id": "uv-bad",
                "type": "unlock_vault",
                "profile_id": "prof_0123456789abcdef",
                "k_db_hex": "not-64-hex",
                "expected_max_db_epoch": 1,
            }
        )
    assert bad_key_exc.value.code == "ERR_INVALID_KEY_FORMAT"
    assert "not-64-hex" not in bad_key_exc.value.message

    lv = validate_lock_vault_frame({"v": 1, "req_id": "lv-1", "type": "lock_vault", "profile_id": None})
    assert lv["profile_id"] is None


def test_sqlcipher_encryption_wal_integrity_wrong_key_and_tampering(tmp_path):
    shared_dir = tmp_path / "shared"
    profiles_dir = tmp_path / "profiles"
    registry = SharedAppRegistry(shared_dir)
    registry.initialize_sync()
    vault = SqlCipherVaultManager(profiles_dir, registry)

    prof_a = "prof_a1b2c3d4e5f60708"
    key_a = secrets.token_hex(32)
    wrong_key = secrets.token_hex(32)

    try:
        _prepare_staged_meta(profiles_dir, prof_a)
        created = vault.create_vault_sync(
            profile_id=prof_a,
            display_name="Traveler One",
            k_db_hex=key_a,
            vault_epoch=1,
        )
        assert created["cipher_version"].startswith("4.")

        # Picker registry contains minimal display fields only
        rows = registry.list_profiles_sync()
        assert len(rows) == 1
        assert rows[0]["display_name"] == "Traveler One"
        assert set(rows[0].keys()) == {
            "id",
            "display_name",
            "initials",
            "accent_color",
            "created_at",
            "last_unlocked_at",
            "vault_version",
        }

        # Unlock, insert sensitive route search into encrypted cache, check ciphertext + WAL on disk
        unlocked = vault.unlock_vault_sync(
            profile_id=prof_a,
            k_db_hex=key_a,
            expected_max_db_epoch=1,
        )
        assert unlocked["db_epoch"] == 1
        assert unlocked["cipher_version"].startswith("4.")

        import asyncio

        asyncio.run(
            vault.upsert_route_cache(
                "Delhi::Goa::2026-12-25::4500::cheap",
                {"secret_destination": "Goa", "budget": 4500},
            )
        )

        db_path = profiles_dir / prof_a / "profile.db"
        wal_path = Path(f"{db_path}-wal")
        raw_db = db_path.read_bytes()
        assert b"SQLite format 3" not in raw_db
        assert b"Delhi" not in raw_db
        assert b"Goa" not in raw_db
        if wal_path.exists():
            raw_wal = wal_path.read_bytes()
            assert b"Delhi" not in raw_wal
            assert b"Goa" not in raw_wal

        vault.lock_vault_sync(prof_a)

        # File permissions on Unix must remain strict
        if os.name == "posix":
            assert (db_path.stat().st_mode & 0o777) == 0o600
            assert ((profiles_dir / prof_a).stat().st_mode & 0o777) == 0o700

        # Wrong key rejected
        with pytest.raises(VaultOperationError) as wrong_exc:
            vault.unlock_vault_sync(profile_id=prof_a, k_db_hex=wrong_key, expected_max_db_epoch=1)
        assert wrong_exc.value.code == "ERR_CIPHER_OPEN_FAILED"

        # Split-epoch rollback rejected (DB epoch=2 > metadata expected_max_db_epoch=1)
        prof_split = "prof_bbbbbbbbbbbbbbbb"
        _prepare_staged_meta(profiles_dir, prof_split)
        vault.create_vault_sync(
            profile_id=prof_split,
            display_name="Epoch Check",
            k_db_hex=key_a,
            vault_epoch=2,
        )
        with pytest.raises(VaultOperationError) as split_exc:
            vault.unlock_vault_sync(profile_id=prof_split, k_db_hex=key_a, expected_max_db_epoch=1)
        assert split_exc.value.code == "ERR_SPLIT_EPOCH_MISMATCH"

        # Tamper byte 100 and byte 5000 -> caught by SQLCipher + PRAGMA integrity_check
        original = bytearray(db_path.read_bytes())
        tampered_5k = bytearray(original)
        tampered_5k[5000] ^= 0xFF
        db_path.write_bytes(bytes(tampered_5k))
        with pytest.raises(VaultOperationError):
            vault.unlock_vault_sync(profile_id=prof_a, k_db_hex=key_a, expected_max_db_epoch=1)

        tampered_hdr = bytearray(original)
        tampered_hdr[100] ^= 0xFF
        db_path.write_bytes(bytes(tampered_hdr))
        with pytest.raises(VaultOperationError):
            vault.unlock_vault_sync(profile_id=prof_a, k_db_hex=key_a, expected_max_db_epoch=1)
    finally:
        vault.close_sync()
        registry.close_sync()


def test_cross_profile_isolation_profile_swap_and_interrupted_staging_recovery(tmp_path):
    shared_dir = tmp_path / "shared"
    profiles_dir = tmp_path / "profiles"
    registry = SharedAppRegistry(shared_dir)
    registry.initialize_sync()

    # Create interrupted staging artifact before constructing vault manager
    stale = profiles_dir / ".staging" / "prof_deadbeefdeadbeef"
    stale.mkdir(parents=True, exist_ok=True)
    (stale / "profile.db").write_bytes(b"incomplete")

    vault = SqlCipherVaultManager(profiles_dir, registry)
    assert not stale.exists()
    assert recover_incomplete_vault_staging(profiles_dir) == 0

    prof_a = "prof_1111111111111111"
    prof_b = "prof_2222222222222222"
    key_a = secrets.token_hex(32)
    key_b = secrets.token_hex(32)

    try:
        _prepare_staged_meta(profiles_dir, prof_a)
        vault.create_vault_sync(profile_id=prof_a, display_name="Profile A", k_db_hex=key_a)

        _prepare_staged_meta(profiles_dir, prof_b)
        vault.create_vault_sync(profile_id=prof_b, display_name="Profile B", k_db_hex=key_b)

        # Failed create_vault without staged vault.meta.json must not corrupt existing A or B
        with pytest.raises(VaultOperationError) as miss_exc:
            vault.create_vault_sync(
                profile_id="prof_3333333333333333",
                display_name="Incomplete",
                k_db_hex=secrets.token_hex(32),
            )
        assert miss_exc.value.code == "ERR_STAGED_META_MISSING"
        assert len(registry.list_profiles_sync()) == 2

        # Write cache in Profile A, refuse simultaneous Profile B unlock, isolate reads
        vault.unlock_vault_sync(profile_id=prof_a, k_db_hex=key_a, expected_max_db_epoch=1)
        import asyncio

        asyncio.run(vault.upsert_route_cache("A::B::2026-01-01::1000::fast", {"only": "A"}))
        with pytest.raises(VaultOperationError) as already_exc:
            vault.unlock_vault_sync(profile_id=prof_b, k_db_hex=key_b, expected_max_db_epoch=1)
        assert already_exc.value.code == "ERR_VAULT_ALREADY_OPEN"
        vault.lock_vault_sync(prof_a)

        vault.unlock_vault_sync(profile_id=prof_b, k_db_hex=key_b, expected_max_db_epoch=1)
        assert asyncio.run(vault.get_route_cache("A::B::2026-01-01::1000::fast")) is None
        vault.lock_vault_sync(prof_b)

        # Copy Profile B's DB onto Profile A and attempt opening with Profile B's key -> profile swap caught!
        db_a = profiles_dir / prof_a / "profile.db"
        db_b = profiles_dir / prof_b / "profile.db"
        db_a.write_bytes(db_b.read_bytes())
        with pytest.raises(VaultOperationError) as swap_exc:
            vault.unlock_vault_sync(profile_id=prof_a, k_db_hex=key_b, expected_max_db_epoch=1)
        assert swap_exc.value.code == "ERR_PROFILE_SWAP_DETECTED"
    finally:
        vault.close_sync()
        registry.close_sync()


def test_redaction_strips_db_keys_and_wrapped_fields():
    k_db = secrets.token_hex(32)
    filt = SecretRedactionFilter()
    filt.register_secret(k_db)
    raw = json.dumps({"v": 1, "req_id": "u1", "type": "unlock_vault", "k_db_hex": k_db})
    scrubbed = filt.redact(raw)
    assert k_db not in scrubbed
    assert "[REDACTED]" in scrubbed
