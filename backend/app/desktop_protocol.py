from __future__ import annotations

import json
import re
from typing import Any, BinaryIO

PROTOCOL_VERSION = 1
MAX_CONTROL_FRAME_BYTES = 64 * 1024

LIFECYCLE_COMMANDS = frozenset({"init", "shutdown"})
VAULT_COMMANDS = frozenset({"create_vault", "unlock_vault", "lock_vault", "delete_vault"})
RESERVED_VAULT_COMMANDS = frozenset({"bump_epoch", "rekey_vault"})

_PROFILE_ID_RE = re.compile(r"^prof_[0-9a-f]{16}$")
_HEX_KEY_RE = re.compile(r"^[0-9a-fA-F]{64}$")


class ProtocolError(Exception):
    """Structured control-pipe protocol validation failure."""

    def __init__(self, code: str, message: str, req_id: str | None = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.req_id = req_id


def read_bounded_line(stream: BinaryIO, max_bytes: int = MAX_CONTROL_FRAME_BYTES) -> tuple[bytes | None, bool]:
    """
    Reads a single newline-delimited frame safely without unbounded memory growth.
    Returns (None, False) on EOF, or (b"", True) if the line exceeds max_bytes.
    """
    raw = stream.readline(max_bytes + 1)
    if not raw:
        return None, False

    if len(raw) > max_bytes or (len(raw) == max_bytes and not raw.endswith(b"\n")):
        if not raw.endswith(b"\n"):
            while True:
                chunk = stream.readline(8192)
                if not chunk or chunk.endswith(b"\n"):
                    break
        return b"", True

    return raw.rstrip(b"\r\n"), False


def _extract_safe_req_id(payload: Any) -> str | None:
    if not isinstance(payload, dict):
        return None
    req_id = payload.get("req_id")
    if isinstance(req_id, str):
        cleaned = req_id.strip()
        if cleaned and len(cleaned) <= 128:
            return cleaned
    return None


def _require_profile_id(frame: dict[str, Any], req_id: str) -> str:
    profile_id = frame.get("profile_id")
    if not isinstance(profile_id, str) or not _PROFILE_ID_RE.fullmatch(profile_id):
        raise ProtocolError(
            "ERR_INVALID_PROFILE_ID",
            "Control frame requires a valid profile_id",
            req_id=req_id,
        )
    return profile_id


def _require_k_db_hex(frame: dict[str, Any], req_id: str) -> str:
    key_hex = frame.get("k_db_hex")
    if not isinstance(key_hex, str) or not _HEX_KEY_RE.fullmatch(key_hex.strip()):
        raise ProtocolError(
            "ERR_INVALID_KEY_FORMAT",
            "Control frame requires a valid 64-character hex database key",
            req_id=req_id,
        )
    return key_hex.strip()


def parse_control_frame(raw_bytes: bytes) -> dict[str, Any]:
    """Validates a raw NDJSON control frame against protocol v1 constraints."""
    if len(raw_bytes) > MAX_CONTROL_FRAME_BYTES:
        raise ProtocolError("ERR_FRAME_TOO_LARGE", "Control frame exceeds 64 KiB limit")

    try:
        decoded = raw_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ProtocolError("ERR_MALFORMED_CONTROL_FRAME", "Control frame must be valid UTF-8") from exc

    if not decoded.strip():
        raise ProtocolError("ERR_MALFORMED_CONTROL_FRAME", "Control frame must not be empty")

    try:
        payload = json.loads(decoded)
    except json.JSONDecodeError as exc:
        raise ProtocolError("ERR_MALFORMED_CONTROL_FRAME", "Control frame must be valid JSON") from exc

    if not isinstance(payload, dict):
        raise ProtocolError("ERR_MALFORMED_CONTROL_FRAME", "Control frame must be a JSON object")

    req_id = _extract_safe_req_id(payload)
    version = payload.get("v")
    if not isinstance(version, int) or isinstance(version, bool) or version != PROTOCOL_VERSION:
        raise ProtocolError(
            "ERR_UNSUPPORTED_VERSION",
            f"Unsupported control protocol version; expected v={PROTOCOL_VERSION}",
            req_id=req_id,
        )

    if req_id is None:
        raise ProtocolError(
            "ERR_INVALID_REQUEST_ID",
            "Control frame requires a non-empty string req_id",
            req_id=None,
        )

    msg_type = payload.get("type")
    if not isinstance(msg_type, str) or not msg_type.strip():
        raise ProtocolError(
            "ERR_MALFORMED_CONTROL_FRAME",
            "Control frame requires a non-empty string type",
            req_id=req_id,
        )

    payload["req_id"] = req_id
    payload["type"] = msg_type.strip()
    return payload


def validate_init_frame(frame: dict[str, Any]) -> dict[str, str]:
    """Validates the initial handshake frame without echoing sensitive tokens."""
    req_id = frame["req_id"]
    if frame["type"] != "init":
        raise ProtocolError(
            "ERR_INIT_REQUIRED",
            "First control frame must be type 'init'",
            req_id=req_id,
        )

    sidecar_token = frame.get("sidecar_token")
    if not isinstance(sidecar_token, str) or len(sidecar_token.strip()) < 32:
        raise ProtocolError(
            "ERR_INVALID_INIT_TOKEN",
            "init frame requires a valid sidecar_token",
            req_id=req_id,
        )

    app_data_dir = frame.get("app_data_dir")
    logs_dir = frame.get("logs_dir")
    if not isinstance(app_data_dir, str) or not app_data_dir.strip():
        raise ProtocolError(
            "ERR_INVALID_INIT_PATHS",
            "init frame requires app_data_dir",
            req_id=req_id,
        )
    if not isinstance(logs_dir, str) or not logs_dir.strip():
        raise ProtocolError(
            "ERR_INVALID_INIT_PATHS",
            "init frame requires logs_dir",
            req_id=req_id,
        )

    profiles_dir = frame.get("profiles_dir")
    if profiles_dir is not None and (not isinstance(profiles_dir, str) or not profiles_dir.strip()):
        raise ProtocolError(
            "ERR_INVALID_INIT_PATHS",
            "init frame profiles_dir must be a non-empty string when provided",
            req_id=req_id,
        )

    return {
        "req_id": req_id,
        "sidecar_token": sidecar_token.strip(),
        "app_data_dir": app_data_dir.strip(),
        "logs_dir": logs_dir.strip(),
        "profiles_dir": profiles_dir.strip() if isinstance(profiles_dir, str) else "",
    }


def validate_create_vault_frame(frame: dict[str, Any]) -> dict[str, Any]:
    req_id = frame["req_id"]
    profile_id = _require_profile_id(frame, req_id)
    display_name = frame.get("display_name")
    if not isinstance(display_name, str) or not display_name.strip() or len(display_name.strip()) > 64:
        raise ProtocolError(
            "ERR_INVALID_PROFILE_NAME",
            "create_vault requires display_name between 1 and 64 characters",
            req_id=req_id,
        )

    vault_epoch = frame.get("vault_epoch", 1)
    if not isinstance(vault_epoch, int) or isinstance(vault_epoch, bool) or vault_epoch < 1:
        raise ProtocolError(
            "ERR_INVALID_VAULT_EPOCH",
            "create_vault requires vault_epoch >= 1",
            req_id=req_id,
        )

    k_db_hex = _require_k_db_hex(frame, req_id)

    initials = frame.get("initials")
    if initials is not None and (not isinstance(initials, str) or len(initials.strip()) > 8):
        raise ProtocolError("ERR_MALFORMED_CONTROL_FRAME", "Invalid initials field", req_id=req_id)

    accent_color = frame.get("accent_color")
    if accent_color is not None and (not isinstance(accent_color, str) or len(accent_color.strip()) > 16):
        raise ProtocolError("ERR_MALFORMED_CONTROL_FRAME", "Invalid accent_color field", req_id=req_id)

    return {
        "req_id": req_id,
        "profile_id": profile_id,
        "display_name": display_name.strip(),
        "initials": initials.strip() if isinstance(initials, str) else None,
        "accent_color": accent_color.strip() if isinstance(accent_color, str) else None,
        "vault_epoch": vault_epoch,
        "k_db_hex": k_db_hex,
    }


def validate_unlock_vault_frame(frame: dict[str, Any]) -> dict[str, Any]:
    req_id = frame["req_id"]
    profile_id = _require_profile_id(frame, req_id)
    k_db_hex = _require_k_db_hex(frame, req_id)

    expected_max_db_epoch = frame.get("expected_max_db_epoch")
    if (
        not isinstance(expected_max_db_epoch, int)
        or isinstance(expected_max_db_epoch, bool)
        or expected_max_db_epoch < 1
    ):
        raise ProtocolError(
            "ERR_INVALID_VAULT_EPOCH",
            "unlock_vault requires integer expected_max_db_epoch >= 1",
            req_id=req_id,
        )

    return {
        "req_id": req_id,
        "profile_id": profile_id,
        "k_db_hex": k_db_hex,
        "expected_max_db_epoch": expected_max_db_epoch,
    }


def validate_lock_vault_frame(frame: dict[str, Any]) -> dict[str, Any]:
    req_id = frame["req_id"]
    raw_pid = frame.get("profile_id")
    profile_id = _require_profile_id(frame, req_id) if raw_pid is not None else None
    return {
        "req_id": req_id,
        "profile_id": profile_id,
    }


def validate_delete_vault_frame(frame: dict[str, Any]) -> dict[str, str]:
    req_id = frame["req_id"]
    profile_id = _require_profile_id(frame, req_id)
    return {
        "req_id": req_id,
        "profile_id": profile_id,
    }


def format_protocol_frame(payload: dict[str, Any]) -> str:
    """Serializes a protocol v1 NDJSON line ensuring output stays within 64 KiB."""
    encoded = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
    if len(encoded.encode("utf-8")) > MAX_CONTROL_FRAME_BYTES:
        fallback = json.dumps(
            {
                "v": PROTOCOL_VERSION,
                "req_id": payload.get("req_id"),
                "type": "err",
                "code": "ERR_RESPONSE_TOO_LARGE",
                "message": "Outbound control frame exceeds 64 KiB limit",
            },
            separators=(",", ":"),
        )
        return fallback + "\n"
    return encoded + "\n"
