from __future__ import annotations

import json
import os
import secrets
import subprocess
import sys
from pathlib import Path

import httpx
import pytest
from starlette.testclient import TestClient

from app.core.config import create_desktop_settings, settings
from app.core.logging_desktop import SecretRedactionFilter
from app.db.repositories import itinerary_repo, route_cache_repo
from app.desktop_protocol import (
    MAX_CONTROL_FRAME_BYTES,
    PROTOCOL_VERSION,
    ProtocolError,
    format_protocol_frame,
    parse_control_frame,
    read_bounded_line,
    validate_init_frame,
)
from app.main import app as desktop_asgi_app
from app.main_desktop import create_desktop_app

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _test_route_payload() -> dict:
    return {
        "id": "train-12821",
        "mode": "train",
        "provider": "Dhauli Express",
        "source": "Kolkata",
        "destination": "Bhubaneswar",
        "departure_time": "2026-12-20T09:15:00",
        "arrival_time": "2026-12-20T16:25:00",
        "duration_minutes": 430,
        "price": 550.0,
        "currency": "INR",
        "stops": 3,
        "multimodal": False,
        "segments": [],
        "score": 91.5,
        "tags": ["Balanced"],
        "booking_source": "IRCTC",
        "booking_url": "https://www.irctc.co.in/nget/train-search",
        "data_quality": "estimated",
    }


def test_desktop_protocol_validation_and_size_limits():
    token = secrets.token_hex(32)
    raw = json.dumps(
        {
            "v": PROTOCOL_VERSION,
            "req_id": "init-1",
            "type": "init",
            "sidecar_token": token,
            "app_data_dir": "/tmp/rw-data",
            "logs_dir": "/tmp/rw-logs",
        }
    ).encode("utf-8")
    parsed = parse_control_frame(raw)
    validated = validate_init_frame(parsed)
    assert validated["sidecar_token"] == token

    # Invalid protocol versions
    for bad_version in (0, 2, "1", True, None):
        with pytest.raises(ProtocolError) as exc:
            parse_control_frame(
                json.dumps({"v": bad_version, "req_id": "r1", "type": "shutdown"}).encode("utf-8")
            )
        assert exc.value.code == "ERR_UNSUPPORTED_VERSION"

    # Invalid or missing req_id
    with pytest.raises(ProtocolError) as exc:
        parse_control_frame(json.dumps({"v": 1, "req_id": "   ", "type": "shutdown"}).encode("utf-8"))
    assert exc.value.code == "ERR_INVALID_REQUEST_ID"

    # Oversized inbound frame (> 64 KiB)
    oversized = b'{"v":1,"req_id":"r1","type":"init","pad":"' + (b"x" * MAX_CONTROL_FRAME_BYTES) + b'"}\n'
    with pytest.raises(ProtocolError) as exc:
        parse_control_frame(oversized)
    assert exc.value.code == "ERR_FRAME_TOO_LARGE"

    # Bounded stream reader drains > 64 KiB lines safely without holding full buffer
    import io

    stream = io.BytesIO(oversized + b'{"v":1,"req_id":"r2","type":"shutdown"}\n')
    line1, too_large = read_bounded_line(stream)
    assert too_large is True and line1 == b""
    line2, too_large2 = read_bounded_line(stream)
    assert too_large2 is False
    assert parse_control_frame(line2)["type"] == "shutdown"

    # Outbound format cap
    huge_out = format_protocol_frame({"v": 1, "req_id": "r3", "type": "ack", "pad": "x" * 70000})
    assert "ERR_RESPONSE_TOO_LARGE" in huge_out
    assert len(huge_out.encode("utf-8")) <= MAX_CONTROL_FRAME_BYTES


def test_secret_redaction_filter():
    secret = "tok_" + secrets.token_hex(24)
    filt = SecretRedactionFilter()
    filt.register_secret(secret)

    redacted = filt.redact(f'{{"sidecar_token":"{secret}","x-routewise-sidecar-token": "{secret}"}}')
    assert secret not in redacted
    assert redacted.count("[REDACTED]") >= 2


def test_desktop_settings_exclude_email_auth_and_mongo():
    desktop_settings = create_desktop_settings()
    assert desktop_settings.is_desktop_mode is True
    assert desktop_settings.app_env == "desktop"
    assert desktop_settings.storage_backend == "desktop"
    assert desktop_settings.openai_api_key == ""
    assert desktop_settings.ai_provider == "mock"

    for removed_attr in (
        "mongodb_uri",
        "mongodb_db_name",
        "brevo_api_key",
        "brevo_sender_email",
        "smtp_host",
        "smtp_user",
        "smtp_password",
        "otp_expire_minutes",
        "session_secret",
        "frontend_origin",
    ):
        assert not hasattr(desktop_settings, removed_attr)

    assert settings.is_desktop_mode is True
    asgi_paths = {route.path for route in desktop_asgi_app.routes}
    assert "/health" in asgi_paths
    assert "/api/v1/routes/search" in asgi_paths
    assert "/api/v1/recommendation" in asgi_paths
    assert "/api/v1/itinerary/generate" in asgi_paths
    assert "/api/v1/auth/send-otp" not in asgi_paths
    assert "/api/v1/auth/verify-otp" not in asgi_paths
    assert "/api/v1/auth/me" not in asgi_paths
    assert "/uploads" not in asgi_paths


def test_desktop_app_token_host_guards_and_no_silent_memory_fallback(tmp_path, monkeypatch):
    token = secrets.token_hex(32)
    monkeypatch.setattr(settings, "desktop_mode", True)
    monkeypatch.setattr(settings, "storage_backend", "desktop")
    assert not hasattr(route_cache_repo, "_memory_cache")
    assert not hasattr(itinerary_repo, "_memory_store")

    desktop_app = create_desktop_app(
        sidecar_token=token,
        expected_host="testserver",
        app_data_dir=str(tmp_path / "data"),
        logs_dir=str(tmp_path / "logs"),
    )

    desktop_paths = {route.path for route in desktop_app.routes}
    assert "/api/v1/auth/send-otp" not in desktop_paths
    assert "/api/v1/auth/verify-otp" not in desktop_paths
    assert "/uploads" not in desktop_paths

    with TestClient(desktop_app) as client:
        # Missing/wrong token fails on /health and API routes
        assert client.get("/health").status_code == 401
        assert client.get("/health", headers={"X-RouteWise-Sidecar-Token": "wrong"}).status_code == 401

        # Host mismatch fails with 403
        assert (
            client.get(
                "/health",
                headers={"Host": "evil.example", "X-RouteWise-Sidecar-Token": token},
            ).status_code
            == 403
        )

        # Valid token passes /health without Mongo/Brevo
        health = client.get("/health", headers={"X-RouteWise-Sidecar-Token": token})
        assert health.status_code == 200
        hdata = health.json()
        assert hdata["status"] == "ok"
        assert hdata["mode"] == "desktop"
        assert hdata["storage_ready"] is False
        assert hdata["trains_loaded"] is True

        # Locked vault endpoints reject access with 423 Locked
        assert (
            client.get(
                "/api/v1/desktop/profile",
                headers={"X-RouteWise-Sidecar-Token": token},
            ).status_code
            == 423
        )
        assert (
            client.get(
                "/api/v1/desktop/saved-trips",
                headers={"X-RouteWise-Sidecar-Token": token},
            ).status_code
            == 423
        )

        # Stateless recommendation endpoint works offline with token
        rec_res = client.post(
            "/api/v1/recommendation",
            headers={"X-RouteWise-Sidecar-Token": token},
            json={
                "query": {
                    "source": "Kolkata",
                    "destination": "Bhubaneswar",
                    "journey_date": "2026-12-20",
                    "budget": 2000,
                    "preference": "balanced",
                },
                "options": [_test_route_payload()],
            },
        )
        assert rec_res.status_code == 200
        assert rec_res.json()["best_route"]["id"] == "train-12821"

        # Persistent repository operations must fail explicitly (503) rather than
        # silently falling back to in-memory storage.
        search_res = client.post(
            "/api/v1/routes/search",
            headers={"X-RouteWise-Sidecar-Token": token},
            json={
                "source": "Kolkata",
                "destination": "Bhubaneswar",
                "journey_date": "2026-12-20",
                "budget": 2000,
                "preference": "balanced",
            },
        )
        assert search_res.status_code == 503

        itin_res = client.post(
            "/api/v1/itinerary/generate",
            headers={"X-RouteWise-Sidecar-Token": token},
            json={
                "source": "Kolkata",
                "destination": "Bhubaneswar",
                "days": 2,
                "route": _test_route_payload(),
                "traveler_profile": "balanced",
            },
        )
        assert itin_res.status_code == 503


def _spawn_sidecar_subprocess() -> subprocess.Popen[str]:
    env = os.environ.copy()
    env["PYTHONPATH"] = str(BACKEND_DIR)
    env["ROUTEWISE_DESKTOP_MODE"] = "1"
    return subprocess.Popen(
        [sys.executable, "-m", "app.main_desktop"],
        cwd=str(BACKEND_DIR),
        env=env,
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )


def test_real_sidecar_rejects_bad_init_and_emits_fatal():
    proc = _spawn_sidecar_subprocess()
    assert proc.stdin is not None and proc.stdout is not None
    try:
        proc.stdin.write(json.dumps({"v": 2, "req_id": "bad-1", "type": "init"}) + "\n")
        proc.stdin.flush()
        line = proc.stdout.readline()
        frame = json.loads(line)
        assert frame["v"] == 1
        assert frame["type"] == "fatal"
        assert frame["code"] == "ERR_UNSUPPORTED_VERSION"
        rc = proc.wait(timeout=5)
        assert rc != 0
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait(timeout=5)


def test_real_sidecar_lifecycle_health_stdout_isolation_redaction_and_shutdown(tmp_path):
    token = secrets.token_hex(32)
    data_dir = tmp_path / "data"
    logs_dir = tmp_path / "logs"

    proc = _spawn_sidecar_subprocess()
    assert proc.stdin is not None and proc.stdout is not None and proc.stderr is not None

    try:
        # 1. Send valid v1 init frame
        proc.stdin.write(
            json.dumps(
                {
                    "v": 1,
                    "req_id": "init-live-1",
                    "type": "init",
                    "sidecar_token": token,
                    "app_data_dir": str(data_dir),
                    "logs_dir": str(logs_dir),
                }
            )
            + "\n"
        )
        proc.stdin.flush()

        ready_line = proc.stdout.readline()
        ready_frame = json.loads(ready_line)
        assert ready_frame["v"] == 1
        assert ready_frame["req_id"] == "init-live-1"
        assert ready_frame["type"] == "ready"
        port = ready_frame["port"]
        assert isinstance(port, int) and port > 0

        # 2. Verify HTTP /health enforces Host + X-RouteWise-Sidecar-Token cleanly
        base_url = f"http://127.0.0.1:{port}"
        no_tok = httpx.get(f"{base_url}/health", timeout=5.0)
        assert no_tok.status_code == 401

        bad_host = httpx.get(
            f"{base_url}/health",
            headers={"Host": "evil.example", "X-RouteWise-Sidecar-Token": token},
            timeout=5.0,
        )
        assert bad_host.status_code == 403

        ok_health = httpx.get(
            f"{base_url}/health",
            headers={"X-RouteWise-Sidecar-Token": token},
            timeout=5.0,
        )
        assert ok_health.status_code == 200
        assert ok_health.json()["trains_loaded"] is True

        # 3. Malformed frame, oversized frame, and reserved Phase 4 frame yield clean stdout protocol errs
        proc.stdin.write("not-valid-json\n")
        proc.stdin.flush()
        err1 = json.loads(proc.stdout.readline())
        assert err1["v"] == 1 and err1["type"] == "err" and err1["code"] == "ERR_MALFORMED_CONTROL_FRAME"

        proc.stdin.write('{"v":1,"req_id":"v1-vault","type":"rekey_vault","profile_id":"prof_0123456789abcdef"}\n')
        proc.stdin.flush()
        err2 = json.loads(proc.stdout.readline())
        assert err2["v"] == 1 and err2["req_id"] == "v1-vault" and err2["code"] == "ERR_NOT_IMPLEMENTED_IN_PHASE4A"

        oversized = '{"v":1,"req_id":"big","type":"shutdown","pad":"' + ("a" * MAX_CONTROL_FRAME_BYTES) + '"}\n'
        proc.stdin.write(oversized)
        proc.stdin.flush()
        err3 = json.loads(proc.stdout.readline())
        assert err3["v"] == 1 and err3["code"] == "ERR_FRAME_TOO_LARGE"

        # 4. Graceful shutdown command
        proc.stdin.write(json.dumps({"v": 1, "req_id": "stop-1", "type": "shutdown"}) + "\n")
        proc.stdin.flush()
        ack = json.loads(proc.stdout.readline())
        assert ack == {"v": 1, "req_id": "stop-1", "type": "ack", "op": "shutdown"}

        rc = proc.wait(timeout=10)
        assert rc == 0

        # Ensure remaining stdout contains only protocol JSON (empty) and logs never leak token
        assert proc.stdout.read() == ""
        stderr_output = proc.stderr.read()
        log_file = logs_dir / "sidecar.log"
        log_contents = log_file.read_text(encoding="utf-8") if log_file.exists() else ""
        assert token not in stderr_output
        assert token not in log_contents
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait(timeout=5)


def test_real_sidecar_shuts_down_on_stdin_eof(tmp_path):
    token = secrets.token_hex(32)
    proc = _spawn_sidecar_subprocess()
    assert proc.stdin is not None and proc.stdout is not None

    try:
        proc.stdin.write(
            json.dumps(
                {
                    "v": 1,
                    "req_id": "init-eof-1",
                    "type": "init",
                    "sidecar_token": token,
                    "app_data_dir": str(tmp_path / "data"),
                    "logs_dir": str(tmp_path / "logs"),
                }
            )
            + "\n"
        )
        proc.stdin.flush()
        ready = json.loads(proc.stdout.readline())
        assert ready["type"] == "ready"

        # Closing stdin simulates abrupt parent termination (kernel EOF)
        proc.stdin.close()
        rc = proc.wait(timeout=10)
        assert rc == 0
    finally:
        if proc.poll() is None:
            proc.kill()
            proc.wait(timeout=5)
