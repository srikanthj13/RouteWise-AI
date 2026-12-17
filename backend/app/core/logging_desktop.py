from __future__ import annotations

import logging
import re
import sys
from logging.handlers import RotatingFileHandler
from pathlib import Path
from typing import Any

_SENSITIVE_FIELD_PATTERN = re.compile(
    r'("(?:sidecar_token|k_db_hex|new_k_db_hex|password|recovery_key|wrapped_dek_b64|salt_b64|nonce_b64|meta_mac_b64|token|authorization)"\s*:\s*")([^"]*)(")',
    re.IGNORECASE,
)
_HEADER_SECRET_PATTERN = re.compile(
    r"((?:x-routewise-sidecar-token|authorization)\s*[:=]\s*)(\S+)",
    re.IGNORECASE,
)
_PRAGMA_HEX_KEY_PATTERN = re.compile(r"x'[0-9a-fA-F]{64}'")


class SecretRedactionFilter(logging.Filter):
    """Masks exact registered secrets and common secret key/header patterns."""

    def __init__(self) -> None:
        super().__init__()
        self._secrets: set[str] = set()

    def register_secret(self, secret: str) -> None:
        cleaned = secret.strip()
        if cleaned:
            self._secrets.add(cleaned)

    def redact(self, text: str) -> str:
        result = _SENSITIVE_FIELD_PATTERN.sub(r"\1[REDACTED]\3", text)
        result = _HEADER_SECRET_PATTERN.sub(r"\1[REDACTED]", result)
        result = _PRAGMA_HEX_KEY_PATTERN.sub("x'[REDACTED]'", result)
        for secret in self._secrets:
            if secret in result:
                result = result.replace(secret, "[REDACTED]")
        return result

    def filter(self, record: logging.LogRecord) -> bool:
        try:
            rendered = record.getMessage()
            redacted = self.redact(rendered)
            record.msg = redacted
            record.args = ()
            if record.exc_info:
                # Scrub formatted traceback text cleanly without emitting secret literals.
                formatted = logging.Formatter().formatException(record.exc_info)
                record.exc_text = self.redact(formatted)
                record.exc_info = None
        except Exception:
            record.msg = "[REDACTED LOG RECORD]"
            record.args = ()
            record.exc_info = None
            record.exc_text = None
        return True


_REDACTION_FILTER = SecretRedactionFilter()


def get_redaction_filter() -> SecretRedactionFilter:
    return _REDACTION_FILTER


def configure_desktop_logging(logs_dir: str | Path) -> Path:
    """
    Configures redacted stderr and rotating sidecar.log logging.
    Never attaches handlers to stdout so the NDJSON protocol pipe stays isolated.
    """
    log_root = Path(logs_dir)
    log_root.mkdir(parents=True, exist_ok=True)
    log_file = log_root / "sidecar.log"

    formatter = logging.Formatter(
        "%(asctime)s [%(levelname)s] %(name)s: %(message)s"
    )

    stderr_handler = logging.StreamHandler(sys.stderr)
    stderr_handler.setLevel(logging.INFO)
    stderr_handler.setFormatter(formatter)
    stderr_handler.addFilter(_REDACTION_FILTER)

    file_handler = RotatingFileHandler(
        log_file,
        maxBytes=5 * 1024 * 1024,
        backupCount=5,
        encoding="utf-8",
    )
    file_handler.setLevel(logging.INFO)
    file_handler.setFormatter(formatter)
    file_handler.addFilter(_REDACTION_FILTER)

    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.setLevel(logging.INFO)
    root_logger.addHandler(stderr_handler)
    root_logger.addHandler(file_handler)

    return log_file


def build_uvicorn_log_config(logs_dir: str | Path) -> dict[str, Any]:
    """Routes Uvicorn internal loggers strictly to stderr and sidecar.log."""
    log_file = str(Path(logs_dir) / "sidecar.log")
    return {
        "version": 1,
        "disable_existing_loggers": False,
        "filters": {
            "redact": {
                "()": lambda: _REDACTION_FILTER,
            }
        },
        "formatters": {
            "standard": {
                "format": "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
            }
        },
        "handlers": {
            "stderr": {
                "class": "logging.StreamHandler",
                "stream": "ext://sys.stderr",
                "formatter": "standard",
                "filters": ["redact"],
            },
            "file": {
                "class": "logging.handlers.RotatingFileHandler",
                "filename": log_file,
                "maxBytes": 5 * 1024 * 1024,
                "backupCount": 5,
                "encoding": "utf-8",
                "formatter": "standard",
                "filters": ["redact"],
            },
        },
        "loggers": {
            "uvicorn": {"handlers": ["stderr", "file"], "level": "INFO", "propagate": False},
            "uvicorn.error": {"handlers": ["stderr", "file"], "level": "INFO", "propagate": False},
            "uvicorn.access": {"handlers": ["stderr", "file"], "level": "WARNING", "propagate": False},
        },
    }
