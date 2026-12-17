from __future__ import annotations

import json
from typing import Any, BinaryIO

PROTOCOL_VERSION = 1
MAX_CONTROL_FRAME_BYTES = 64 * 1024

LIFECYCLE_COMMANDS = frozenset({"init", "shutdown"})
RESERVED_VAULT_COMMANDS = frozenset(
    {"unlock_vault", "bump_epoch", "lock_vault", "rekey_vault"}
)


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
            # Discard the remainder of the oversized line cleanly without keeping it.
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

    return {
        "req_id": req_id,
        "sidecar_token": sidecar_token.strip(),
        "app_data_dir": app_data_dir.strip(),
        "logs_dir": logs_dir.strip(),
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
