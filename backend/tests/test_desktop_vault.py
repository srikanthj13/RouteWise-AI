from __future__ import annotations

import json
import os
import secrets
from pathlib import Path

import pytest
from starlette.testclient import TestClient

from app.core.config import settings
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


def test_duplicate_profile_name_rejected_preserving_existing_profiles(tmp_path: Path):
    profiles_dir = tmp_path / "profiles"
    registry = SharedAppRegistry(tmp_path / "shared")
    registry.initialize_sync()
    vault = SqlCipherVaultManager(profiles_dir, registry)

    prof_a = "prof_aaaabbbbccccdddd"
    prof_dup = "prof_1111222233334444"
    key_a = secrets.token_hex(32)
    key_dup = secrets.token_hex(32)

    try:
        _prepare_staged_meta(profiles_dir, prof_a)
        vault.create_vault_sync(profile_id=prof_a, display_name="Srikanth", k_db_hex=key_a)

        _prepare_staged_meta(profiles_dir, prof_dup)
        with pytest.raises(VaultOperationError) as dup_exc:
            vault.create_vault_sync(
                profile_id=prof_dup,
                display_name="  srikanth  ",
                k_db_hex=key_dup,
            )
        assert dup_exc.value.code == "ERR_DUPLICATE_PROFILE_NAME"
        assert [p["display_name"] for p in registry.list_profiles_sync()] == ["Srikanth"]
        assert not (profiles_dir / prof_dup).exists()
    finally:
        vault.close_sync()
        registry.close_sync()


def test_desktop_profiles_http_endpoint_returns_minimal_picker_metadata_only(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
):
    from app.main_desktop import create_desktop_app

    token = secrets.token_hex(32)
    monkeypatch.setattr(settings, "desktop_mode", True)
    monkeypatch.setattr(settings, "storage_backend", "desktop")

    data_dir = tmp_path / "app_data"
    logs_dir = tmp_path / "logs"
    profiles_dir = data_dir / "profiles"

    desktop_app = create_desktop_app(
        sidecar_token=token,
        expected_host="testserver",
        app_data_dir=str(data_dir),
        logs_dir=str(logs_dir),
        profiles_dir=str(profiles_dir),
    )

    with TestClient(desktop_app) as client:
        assert client.get("/api/v1/desktop/profiles").status_code == 401
        assert (
            client.get(
                "/api/v1/desktop/profiles",
                headers={"Host": "evil.example", "X-RouteWise-Sidecar-Token": token},
            ).status_code
            == 403
        )

        empty_res = client.get(
            "/api/v1/desktop/profiles",
            headers={"X-RouteWise-Sidecar-Token": token},
        )
        assert empty_res.status_code == 200
        assert empty_res.json() == {"profiles": []}

        # Create a profile via the app's own registry + vault manager
        prof_id = "prof_abcdef0123456789"
        _prepare_staged_meta(profiles_dir, prof_id)
        desktop_app.state.vault_manager.create_vault_sync(
            profile_id=prof_id,
            display_name="Aditi Rao",
            k_db_hex=secrets.token_hex(32),
        )

        listed_res = client.get(
            "/api/v1/desktop/profiles",
            headers={"X-RouteWise-Sidecar-Token": token},
        )
        assert listed_res.status_code == 200
        profiles = listed_res.json()["profiles"]
        assert len(profiles) == 1
        assert set(profiles[0].keys()) == {
            "id",
            "display_name",
            "initials",
            "accent_color",
            "created_at",
            "last_unlocked_at",
            "vault_version",
        }
        assert profiles[0]["id"] == prof_id
        assert profiles[0]["display_name"] == "Aditi Rao"
        assert profiles[0]["initials"] == "AR"


def test_profile_rename_avatar_saved_trips_itineraries_and_deletion_isolation(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
):
    from app.main_desktop import create_desktop_app

    token = secrets.token_hex(32)
    monkeypatch.setattr(settings, "desktop_mode", True)
    monkeypatch.setattr(settings, "storage_backend", "desktop")

    data_dir = tmp_path / "app_data"
    logs_dir = tmp_path / "logs"
    profiles_dir = data_dir / "profiles"

    desktop_app = create_desktop_app(
        sidecar_token=token,
        expected_host="testserver",
        app_data_dir=str(data_dir),
        logs_dir=str(logs_dir),
        profiles_dir=str(profiles_dir),
    )
    headers = {"X-RouteWise-Sidecar-Token": token}

    prof_a = "prof_aaaa1111bbbb2222"
    prof_b = "prof_cccc3333dddd4444"
    key_a = secrets.token_hex(32)
    key_b = secrets.token_hex(32)

    with TestClient(desktop_app) as client:
        vault: SqlCipherVaultManager = desktop_app.state.vault_manager
        _prepare_staged_meta(profiles_dir, prof_a)
        vault.create_vault_sync(profile_id=prof_a, display_name="Kavya Iyer", k_db_hex=key_a)
        _prepare_staged_meta(profiles_dir, prof_b)
        vault.create_vault_sync(profile_id=prof_b, display_name="Rohan Das", k_db_hex=key_b)

        # Unlock Profile A -> rename, set avatar_id, save booking + itinerary, search routes
        vault.unlock_vault_sync(profile_id=prof_a, k_db_hex=key_a, expected_max_db_epoch=1)

        rename_ok = client.patch(
            "/api/v1/desktop/profile",
            headers=headers,
            json={"display_name": "Kavya I."},
        )
        assert rename_ok.status_code == 200
        assert rename_ok.json()["profile"]["display_name"] == "Kavya I."
        assert rename_ok.json()["profile"]["initials"] == "KI"

        # Duplicate name conflict rejected (409)
        rename_dup = client.patch(
            "/api/v1/desktop/profile",
            headers=headers,
            json={"display_name": "  rohan das "},
        )
        assert rename_dup.status_code == 409

        # Set and replace avatar_id
        av1 = client.post(
            "/api/v1/desktop/profile/avatar-ref",
            headers=headers,
            json={"avatar_id": "av_0123456789abcdef"},
        )
        assert av1.status_code == 200
        assert av1.json()["avatar_id"] == "av_0123456789abcdef"

        av2 = client.post(
            "/api/v1/desktop/profile/avatar-ref",
            headers=headers,
            json={"avatar_id": "av_fedcba9876543210"},
        )
        assert av2.status_code == 200
        assert av2.json()["previous_avatar_id"] == "av_0123456789abcdef"

        # Save booking route + deduplication + itinerary persistence
        trip_payload = {
            "type": "route",
            "title": "Kolkata to Bhubaneswar via Dhauli Express",
            "mode": "train",
            "provider": "Dhauli Express",
            "source": "Kolkata",
            "destination": "Bhubaneswar",
            "price": 550,
            "duration_minutes": 430,
            "booking_url": "https://www.irctc.co.in/nget/train-search",
        }
        save1 = client.post("/api/v1/desktop/saved-trips", headers=headers, json=trip_payload)
        assert save1.status_code == 200
        trip_id = save1.json()["trip"]["id"]

        save_dup = client.post("/api/v1/desktop/saved-trips", headers=headers, json=trip_payload)
        assert save_dup.status_code == 200
        assert save_dup.json()["trip"]["id"] == trip_id

        search_res = client.post(
            "/api/v1/routes/search",
            headers=headers,
            json={
                "source": "Kolkata",
                "destination": "Bhubaneswar",
                "journey_date": "2026-12-25",
                "budget": 2000,
                "preference": "balanced",
            },
        )
        assert search_res.status_code == 200
        assert len(search_res.json()["options"]) > 0

        best_opt = search_res.json()["options"][0]
        itin_res = client.post(
            "/api/v1/itinerary/generate",
            headers=headers,
            json={
                "source": "Kolkata",
                "destination": "Bhubaneswar",
                "days": 2,
                "route": best_opt,
                "traveler_profile": "peaceful",
            },
        )
        assert itin_res.status_code == 200

        vault.lock_vault_sync(prof_a)

        # Profile B sees zero trips & zero itineraries & no avatar from Profile A
        vault.unlock_vault_sync(profile_id=prof_b, k_db_hex=key_b, expected_max_db_epoch=1)
        assert client.get("/api/v1/desktop/profile", headers=headers).json()["profile"]["avatar_id"] is None
        assert client.get("/api/v1/desktop/saved-trips", headers=headers).json()["count"] == 0

        b_save = client.post(
            "/api/v1/desktop/saved-trips",
            headers=headers,
            json={
                "type": "budget",
                "title": "3-Day Goa Trip Budget (Comfort Standard)",
                "destination": "Goa",
                "days": 3,
                "total_cost": 18500,
            },
        )
        assert b_save.status_code == 200
        vault.lock_vault_sync(prof_b)

        # Delete Profile A -> Profile B remains completely intact
        vault.delete_profile_vault_sync(prof_a)
        assert not (profiles_dir / prof_a).exists()
        assert (profiles_dir / prof_b).exists()

        remaining = client.get("/api/v1/desktop/profiles", headers=headers).json()["profiles"]
        assert [p["id"] for p in remaining] == [prof_b]

        vault.unlock_vault_sync(profile_id=prof_b, k_db_hex=key_b, expected_max_db_epoch=1)
        trips_b_after = client.get("/api/v1/desktop/saved-trips", headers=headers).json()
        assert trips_b_after["count"] == 1
        assert trips_b_after["trips"][0]["destination"] == "Goa"


def test_legacy_v1_sqlcipher_vault_migrates_safely_preserving_user_data(tmp_path: Path):
    from sqlcipher3 import dbapi2 as sqlcipher

    shared_dir = tmp_path / "shared"
    profiles_dir = tmp_path / "profiles"
    registry = SharedAppRegistry(shared_dir)
    registry.initialize_sync()
    vault = SqlCipherVaultManager(profiles_dir, registry)

    prof_id = "prof_9999888877776666"
    key_hex = secrets.token_hex(32)
    profile_dir = profiles_dir / prof_id
    profile_dir.mkdir(parents=True, exist_ok=True)
    (profile_dir / "vault.meta.json").write_text('{"schema_version":1}', encoding="utf-8")
    db_path = profile_dir / "profile.db"

    # Build a legacy v1 encrypted SQLCipher database with obsolete `email` column + existing user rows
    conn = sqlcipher.connect(str(db_path))
    conn.execute(f"PRAGMA key = \"x'{key_hex}'\";")
    conn.execute("PRAGMA cipher_page_size = 4096;")
    conn.execute("PRAGMA cipher_hmac_algorithm = HMAC_SHA512;")
    conn.executescript(
        """
        CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL);
        CREATE TABLE vault_security_state (id INTEGER PRIMARY KEY CHECK (id = 1), profile_id TEXT NOT NULL, vault_epoch INTEGER NOT NULL, updated_at TEXT NOT NULL);
        CREATE TABLE profile_owner (
            id TEXT PRIMARY KEY,
            display_name TEXT NOT NULL,
            first_name TEXT,
            last_name TEXT,
            email TEXT,
            avatar_id TEXT,
            preferences_json TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE TABLE saved_trips (
            id TEXT PRIMARY KEY, saved_at TEXT NOT NULL, trip_type TEXT, title TEXT,
            source TEXT, destination TEXT, mode TEXT, dedup_hash TEXT NOT NULL UNIQUE, payload_json TEXT NOT NULL
        );
        CREATE TABLE saved_itineraries (
            id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, destination TEXT NOT NULL,
            days INTEGER NOT NULL, route_id TEXT, traveler_profile TEXT, payload_json TEXT NOT NULL, created_at TEXT NOT NULL
        );
        CREATE TABLE route_cache (key TEXT PRIMARY KEY, payload_json TEXT NOT NULL, updated_at TEXT NOT NULL);
        """
    )
    conn.execute(
        "INSERT INTO schema_migrations VALUES (1, 'initial_encrypted_vault', '2026-12-01T00:00:00Z')"
    )
    conn.execute(
        "INSERT INTO vault_security_state VALUES (1, ?, 1, '2026-12-01T00:00:00Z')",
        (prof_id,),
    )
    conn.execute(
        "INSERT INTO profile_owner VALUES (?, 'Legacy User', 'Legacy', 'User', 'legacy@example.com', 'av_1122334455667788', '{}', '2026-12-01T00:00:00Z', '2026-12-01T00:00:00Z')",
        (prof_id,),
    )
    conn.execute(
        "INSERT INTO saved_trips VALUES ('trip_legacy01', '2026-12-02T00:00:00Z', 'route', 'Delhi to Agra', 'Delhi', 'Agra', 'train', 'hash123', '{\"title\":\"Delhi to Agra\",\"source\":\"Delhi\",\"destination\":\"Agra\"}')"
    )
    conn.execute(
        "INSERT INTO route_cache VALUES ('delhi::agra::2026-12-20::1500::balanced', '{\"options\":[]}', '2026-12-02T00:00:00Z')"
    )
    conn.commit()
    conn.close()

    registry.register_profile_sync(profile_id=prof_id, display_name="Legacy User")

    try:
        unlocked = vault.unlock_vault_sync(
            profile_id=prof_id,
            k_db_hex=key_hex,
            expected_max_db_epoch=1,
        )
        assert unlocked["profile_id"] == prof_id

        import asyncio

        profile = asyncio.run(vault.get_active_profile())
        assert profile["display_name"] == "Legacy User"
        assert profile["avatar_id"] == "av_1122334455667788"
        assert "email" not in profile

        trips = asyncio.run(vault.list_saved_trips())
        assert len(trips) == 1
        assert trips[0]["id"] == "trip_legacy01"

        cached = asyncio.run(vault.get_route_cache("delhi::agra::2026-12-20::1500::balanced"))
        assert cached is not None

        vault.lock_vault_sync(prof_id)

        verify_conn = sqlcipher.connect(str(db_path))
        verify_conn.execute(f"PRAGMA key = \"x'{key_hex}'\";")
        verify_conn.execute("PRAGMA cipher_page_size = 4096;")
        verify_conn.execute("PRAGMA cipher_hmac_algorithm = HMAC_SHA512;")
        cols = {
            str(r[1])
            for r in verify_conn.execute("PRAGMA table_info(profile_owner);").fetchall()
        }
        assert "email" not in cols
        max_ver = verify_conn.execute("SELECT MAX(version) FROM schema_migrations").fetchone()[0]
        verify_conn.close()
        assert max_ver == 2
    finally:
        vault.close_sync()
        registry.close_sync()
