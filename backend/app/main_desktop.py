from __future__ import annotations

import hmac
import logging
import os
import queue
import socket
import sys
import threading
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, Callable

# Force explicit desktop settings BEFORE importing any app modules.
os.environ["ROUTEWISE_DESKTOP_MODE"] = "1"
os.environ.setdefault("ROUTEWISE_STORAGE_BACKEND", "desktop")

from fastapi import FastAPI, HTTPException, Request  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402
import uvicorn  # noqa: E402

from app.api.v1.endpoints import itinerary, recommendation, routes  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.logging_desktop import (  # noqa: E402
    build_uvicorn_log_config,
    configure_desktop_logging,
    get_redaction_filter,
)
from app.db.errors import DesktopStorageNotConfiguredError  # noqa: E402
from app.db.sqlcipher_vault import SqlCipherVaultManager, VaultOperationError  # noqa: E402
from app.db.sqlite_app import SharedAppRegistry  # noqa: E402
from app.db.vault_context import set_active_vault_manager  # noqa: E402
from app.desktop_protocol import (  # noqa: E402
    MAX_CONTROL_FRAME_BYTES,
    PROTOCOL_VERSION,
    RESERVED_VAULT_COMMANDS,
    ProtocolError,
    format_protocol_frame,
    parse_control_frame,
    read_bounded_line,
    validate_create_vault_frame,
    validate_delete_vault_frame,
    validate_init_frame,
    validate_lock_vault_frame,
    validate_unlock_vault_frame,
)
from app.services.travel_intelligence import TRAIN_DB  # noqa: E402

logger = logging.getLogger("routewise.desktop.sidecar")

_PROTO_WRITE_LOCK = threading.Lock()


class _UpdateProfileRequest(BaseModel):
    display_name: str | None = Field(default=None, max_length=64)
    first_name: str | None = Field(default=None, max_length=32)
    last_name: str | None = Field(default=None, max_length=32)


class _UpdateAvatarRefRequest(BaseModel):
    avatar_id: str | None = Field(default=None, max_length=32)


def emit_protocol_frame(stream: Any, payload: dict[str, Any]) -> None:
    """Thread-safe NDJSON emission on the dedicated stdout protocol stream."""
    line = format_protocol_frame(payload)
    with _PROTO_WRITE_LOCK:
        stream.write(line)
        stream.flush()


def install_stdout_protocol_channel() -> Any:
    """
    Duplicates OS FD 1 into a private protocol stream and redirects FD 1 + sys.stdout
    to stderr so library print() calls never corrupt NDJSON frames.
    """
    proto_fd = os.dup(1)
    os.dup2(2, 1)
    sys.stdout = sys.stderr
    return os.fdopen(proto_fd, "w", encoding="utf-8", buffering=1)


def install_exception_hooks(proto_stream: Any) -> None:
    """Logs redacted exceptions to stderr and emits a safe fatal protocol frame."""

    def handle_uncaught(exc_type: type[BaseException], exc_value: BaseException, exc_tb: Any) -> None:
        if issubclass(exc_type, KeyboardInterrupt):
            return
        logger.critical("Unhandled desktop sidecar exception", exc_info=(exc_type, exc_value, exc_tb))
        try:
            emit_protocol_frame(
                proto_stream,
                {
                    "v": PROTOCOL_VERSION,
                    "type": "fatal",
                    "code": "ERR_UNHANDLED_EXCEPTION",
                    "message": "Sidecar terminated due to an unhandled internal error",
                },
            )
        except Exception:
            pass

    def handle_thread_exception(args: threading.ExceptHookArgs) -> None:
        handle_uncaught(args.exc_type, args.exc_value, args.exc_traceback)

    sys.excepthook = handle_uncaught
    threading.excepthook = handle_thread_exception


def create_desktop_app(
    *,
    sidecar_token: str,
    expected_host: str,
    app_data_dir: str,
    logs_dir: str,
    profiles_dir: str | None = None,
    vault_manager: SqlCipherVaultManager | None = None,
    app_registry: SharedAppRegistry | None = None,
) -> FastAPI:
    """Builds the local FastAPI desktop app with strict loopback token/Host enforcement."""

    resolved_profiles_dir = Path(profiles_dir) if profiles_dir else (Path(app_data_dir) / "profiles")

    @asynccontextmanager
    async def desktop_lifespan(app_instance: FastAPI):
        if not settings.is_desktop_mode:
            raise RuntimeError("Desktop sidecar requires desktop runtime mode")

        Path(app_data_dir).mkdir(parents=True, exist_ok=True)
        Path(logs_dir).mkdir(parents=True, exist_ok=True)
        resolved_profiles_dir.mkdir(parents=True, exist_ok=True)
        settings.app_data_dir = app_data_dir
        settings.logs_dir = logs_dir

        if not TRAIN_DB:
            raise RuntimeError("Static transit catalog (db_trains.json) failed to load")

        owned_registry = app_registry is None
        registry = app_registry or SharedAppRegistry(Path(app_data_dir) / "shared")
        await registry.initialize()

        owned_vault = vault_manager is None
        vault = vault_manager or SqlCipherVaultManager(resolved_profiles_dir, registry)
        set_active_vault_manager(vault)

        app_instance.state.app_registry = registry
        app_instance.state.vault_manager = vault
        app_instance.state.desktop_initialized = True
        app_instance.state.trains_loaded = True
        logger.info("Desktop FastAPI runtime initialized (trains_routes=%d)", len(TRAIN_DB))
        try:
            yield
        finally:
            set_active_vault_manager(None)
            if owned_vault:
                vault.close_sync()
            if owned_registry:
                registry.close_sync()
            logger.info("Desktop FastAPI runtime shutdown complete")

    desktop_app = FastAPI(
        title=f"{settings.app_name} (Desktop)",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        lifespan=desktop_lifespan,
    )

    @desktop_app.exception_handler(DesktopStorageNotConfiguredError)
    async def desktop_storage_not_configured_handler(
        _request: Request, exc: DesktopStorageNotConfiguredError
    ) -> JSONResponse:
        return JSONResponse(status_code=503, content={"detail": str(exc)})

    @desktop_app.exception_handler(VaultOperationError)
    async def vault_operation_error_handler(
        _request: Request, exc: VaultOperationError
    ) -> JSONResponse:
        status_map = {
            "ERR_VAULT_LOCKED": 423,
            "ERR_DUPLICATE_PROFILE_NAME": 409,
            "ERR_INVALID_PROFILE_NAME": 400,
            "ERR_INVALID_AVATAR_ID": 400,
            "ERR_INVALID_TRIP_PAYLOAD": 400,
            "ERR_INVALID_TRIP_ID": 400,
            "ERR_VAULT_MISSING": 404,
        }
        status_code = status_map.get(exc.code, 500)
        return JSONResponse(status_code=status_code, content={"detail": exc.message, "code": exc.code})

    @desktop_app.middleware("http")
    async def sidecar_security_middleware(request: Request, call_next):
        host_header = (request.headers.get("host") or "").strip().lower()
        if host_header != expected_host.lower():
            return JSONResponse(status_code=403, content={"detail": "Forbidden Host header"})

        token_header = (request.headers.get("x-routewise-sidecar-token") or "").strip()
        if not token_header or not hmac.compare_digest(token_header, sidecar_token):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized sidecar request"})

        return await call_next(request)

    desktop_app.include_router(routes.router, prefix=f"{settings.api_v1_prefix}/routes", tags=["routes"])
    desktop_app.include_router(
        recommendation.router,
        prefix=f"{settings.api_v1_prefix}/recommendation",
        tags=["recommendation"],
    )
    desktop_app.include_router(
        itinerary.router,
        prefix=f"{settings.api_v1_prefix}/itinerary",
        tags=["itinerary"],
    )

    @desktop_app.get("/health")
    async def desktop_health_check():
        initialized = bool(getattr(desktop_app.state, "desktop_initialized", False))
        trains_loaded = bool(TRAIN_DB)
        vault: SqlCipherVaultManager | None = getattr(desktop_app.state, "vault_manager", None)
        storage_ready = bool(vault is not None and vault.is_unlocked)
        return {
            "status": "ok" if (initialized and trains_loaded) else "initializing",
            "service": settings.app_name,
            "mode": "desktop",
            "storage_backend": settings.storage_backend,
            "storage_ready": storage_ready,
            "trains_loaded": trains_loaded,
        }

    @desktop_app.get(f"{settings.api_v1_prefix}/desktop/profiles")
    async def desktop_list_profiles():
        registry: SharedAppRegistry | None = getattr(desktop_app.state, "app_registry", None)
        if registry is None:
            return {"profiles": []}
        return {"profiles": registry.list_profiles_sync()}

    def _require_vault() -> SqlCipherVaultManager:
        vault: SqlCipherVaultManager | None = getattr(desktop_app.state, "vault_manager", None)
        if vault is None or not vault.is_unlocked:
            raise VaultOperationError("ERR_VAULT_LOCKED", "Unlock a local profile first")
        return vault

    @desktop_app.get(f"{settings.api_v1_prefix}/desktop/profile")
    async def desktop_get_active_profile():
        return {"profile": await _require_vault().get_active_profile()}

    @desktop_app.patch(f"{settings.api_v1_prefix}/desktop/profile")
    async def desktop_update_active_profile(payload: _UpdateProfileRequest):
        updated = await _require_vault().update_active_profile(
            display_name=payload.display_name,
            first_name=payload.first_name,
            last_name=payload.last_name,
        )
        return {"profile": updated}

    @desktop_app.post(f"{settings.api_v1_prefix}/desktop/profile/avatar-ref")
    async def desktop_set_avatar_ref(payload: _UpdateAvatarRefRequest):
        return await _require_vault().set_active_avatar_id(payload.avatar_id)

    @desktop_app.get(f"{settings.api_v1_prefix}/desktop/saved-trips")
    async def desktop_list_saved_trips():
        trips = await _require_vault().list_saved_trips()
        return {"trips": trips, "count": len(trips)}

    @desktop_app.post(f"{settings.api_v1_prefix}/desktop/saved-trips")
    async def desktop_save_trip(request: Request):
        body = await request.json()
        saved = await _require_vault().save_trip(body)
        return {"trip": saved}

    @desktop_app.delete(f"{settings.api_v1_prefix}/desktop/saved-trips/{{trip_id}}")
    async def desktop_delete_saved_trip(trip_id: str):
        deleted = await _require_vault().delete_saved_trip(trip_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Saved trip not found")
        return {"deleted": True, "id": trip_id}

    return desktop_app


class DesktopUvicornServer(uvicorn.Server):
    """Emits the ready NDJSON frame strictly after ASGI lifespan and socket startup finish."""

    def __init__(self, config: uvicorn.Config, on_started: Callable[[], None]) -> None:
        super().__init__(config)
        self._on_started = on_started

    async def startup(self, sockets: list[socket.socket] | None = None) -> None:
        await super().startup(sockets=sockets)
        if not self.should_exit:
            self._on_started()


def _wait_for_init_frame(stdin_binary: Any, timeout_seconds: float = 15.0) -> dict[str, str]:
    result_queue: queue.Queue[tuple[str, Any]] = queue.Queue(maxsize=1)

    def _read_once() -> None:
        try:
            raw_line, too_large = read_bounded_line(stdin_binary, MAX_CONTROL_FRAME_BYTES)
            if too_large:
                result_queue.put(
                    (
                        "err",
                        ProtocolError("ERR_FRAME_TOO_LARGE", "Initial control frame exceeds 64 KiB limit"),
                    )
                )
                return
            if raw_line is None:
                result_queue.put(
                    ("err", ProtocolError("ERR_INIT_EOF", "stdin closed before receiving init frame"))
                )
                return
            frame = parse_control_frame(raw_line)
            validated = validate_init_frame(frame)
            result_queue.put(("ok", validated))
        except ProtocolError as exc:
            result_queue.put(("err", exc))
        except Exception:
            result_queue.put(
                ("err", ProtocolError("ERR_INIT_FAILED", "Unexpected failure parsing init frame"))
            )

    reader = threading.Thread(target=_read_once, name="sidecar-init-reader", daemon=True)
    reader.start()

    try:
        kind, payload = result_queue.get(timeout=timeout_seconds)
    except queue.Empty as exc:
        raise ProtocolError("ERR_INIT_TIMEOUT", "Timed out waiting for init frame") from exc

    if kind != "ok":
        raise payload
    return payload


def _start_control_loop(
    *,
    stdin_binary: Any,
    proto_stream: Any,
    server: DesktopUvicornServer,
    vault_manager: SqlCipherVaultManager,
) -> threading.Thread:
    def _emit_err(req_id: str | None, code: str, message: str) -> None:
        emit_protocol_frame(
            proto_stream,
            {
                "v": PROTOCOL_VERSION,
                "req_id": req_id,
                "type": "err",
                "code": code,
                "message": message,
            },
        )

    def _loop() -> None:
        while not server.should_exit:
            raw_line, too_large = read_bounded_line(stdin_binary, MAX_CONTROL_FRAME_BYTES)
            if too_large:
                _emit_err(None, "ERR_FRAME_TOO_LARGE", "Control frame exceeds 64 KiB limit")
                continue

            if raw_line is None:
                logger.info("stdin closed (parent EOF); locking vault and shutting down sidecar cleanly")
                try:
                    vault_manager.lock_vault_sync(None)
                except Exception:
                    pass
                server.should_exit = True
                break

            try:
                frame = parse_control_frame(raw_line)
            except ProtocolError as exc:
                _emit_err(exc.req_id, exc.code, exc.message)
                continue

            msg_type = frame["type"]
            req_id = frame["req_id"]

            if msg_type == "create_vault":
                validated = None
                try:
                    validated = validate_create_vault_frame(frame)
                    get_redaction_filter().register_secret(validated["k_db_hex"])
                    result = vault_manager.create_vault_sync(
                        profile_id=validated["profile_id"],
                        display_name=validated["display_name"],
                        k_db_hex=validated["k_db_hex"],
                        vault_epoch=validated["vault_epoch"],
                        initials=validated["initials"],
                        accent_color=validated["accent_color"],
                    )
                    emit_protocol_frame(
                        proto_stream,
                        {
                            "v": PROTOCOL_VERSION,
                            "req_id": req_id,
                            "type": "ack",
                            "op": "create_vault",
                            "profile_id": result["profile_id"],
                            "db_epoch": result["vault_epoch"],
                            "cipher_version": result["cipher_version"],
                        },
                    )
                except (ProtocolError, VaultOperationError) as exc:
                    _emit_err(req_id, exc.code, exc.message)
                except Exception as exc:
                    _emit_err(req_id, "ERR_CREATE_VAULT_FAILED", f"Vault creation error: {type(exc).__name__}")
                finally:
                    frame.pop("k_db_hex", None)
                    if validated is not None:
                        validated.pop("k_db_hex", None)
                continue

            if msg_type == "unlock_vault":
                validated = None
                try:
                    validated = validate_unlock_vault_frame(frame)
                    get_redaction_filter().register_secret(validated["k_db_hex"])
                    result = vault_manager.unlock_vault_sync(
                        profile_id=validated["profile_id"],
                        k_db_hex=validated["k_db_hex"],
                        expected_max_db_epoch=validated["expected_max_db_epoch"],
                    )
                    emit_protocol_frame(
                        proto_stream,
                        {
                            "v": PROTOCOL_VERSION,
                            "req_id": req_id,
                            "type": "ack",
                            "op": "unlock_vault",
                            "profile_id": result["profile_id"],
                            "db_epoch": result["db_epoch"],
                            "cipher_version": result["cipher_version"],
                        },
                    )
                except (ProtocolError, VaultOperationError) as exc:
                    _emit_err(req_id, exc.code, exc.message)
                except Exception as exc:
                    _emit_err(req_id, "ERR_CIPHER_OPEN_FAILED", f"Vault unlock error: {type(exc).__name__}")
                finally:
                    frame.pop("k_db_hex", None)
                    if validated is not None:
                        validated.pop("k_db_hex", None)
                continue

            if msg_type == "lock_vault":
                try:
                    validated = validate_lock_vault_frame(frame)
                    locked_id = vault_manager.lock_vault_sync(validated["profile_id"])
                    emit_protocol_frame(
                        proto_stream,
                        {
                            "v": PROTOCOL_VERSION,
                            "req_id": req_id,
                            "type": "ack",
                            "op": "lock_vault",
                            "profile_id": locked_id or validated["profile_id"],
                        },
                    )
                except (ProtocolError, VaultOperationError) as exc:
                    _emit_err(req_id, exc.code, exc.message)
                except Exception as exc:
                    _emit_err(req_id, "ERR_LOCK_VAULT_FAILED", f"Vault lock error: {type(exc).__name__}")
                continue

            if msg_type == "delete_vault":
                try:
                    validated = validate_delete_vault_frame(frame)
                    deleted_res = vault_manager.delete_profile_vault_sync(validated["profile_id"])
                    emit_protocol_frame(
                        proto_stream,
                        {
                            "v": PROTOCOL_VERSION,
                            "req_id": req_id,
                            "type": "ack",
                            "op": "delete_vault",
                            "profile_id": deleted_res["profile_id"],
                        },
                    )
                except (ProtocolError, VaultOperationError) as exc:
                    _emit_err(req_id, exc.code, exc.message)
                except Exception as exc:
                    _emit_err(req_id, "ERR_DELETE_VAULT_FAILED", f"Vault deletion error: {type(exc).__name__}")
                continue

            if msg_type == "shutdown":
                logger.info("Received shutdown control command (req_id=%s)", req_id)
                try:
                    vault_manager.lock_vault_sync(None)
                except Exception:
                    pass
                emit_protocol_frame(
                    proto_stream,
                    {
                        "v": PROTOCOL_VERSION,
                        "req_id": req_id,
                        "type": "ack",
                        "op": "shutdown",
                    },
                )
                server.should_exit = True
                break

            if msg_type == "init":
                _emit_err(req_id, "ERR_ALREADY_INITIALIZED", "Sidecar already initialized")
                continue

            if msg_type in RESERVED_VAULT_COMMANDS:
                _emit_err(
                    req_id,
                    "ERR_NOT_IMPLEMENTED_IN_PHASE4A",
                    f"Command '{msg_type}' is reserved for a later milestone",
                )
                continue

            _emit_err(req_id, "ERR_UNKNOWN_COMMAND", "Unsupported control command")

    thread = threading.Thread(target=_loop, name="sidecar-control-loop", daemon=True)
    thread.start()
    return thread


def main() -> int:
    proto_stream = install_stdout_protocol_channel()
    stdin_binary = sys.stdin.buffer

    try:
        init_cfg = _wait_for_init_frame(stdin_binary, timeout_seconds=15.0)
    except ProtocolError as exc:
        emit_protocol_frame(
            proto_stream,
            {
                "v": PROTOCOL_VERSION,
                "req_id": exc.req_id,
                "type": "fatal",
                "code": exc.code,
                "message": exc.message,
            },
        )
        return 1

    get_redaction_filter().register_secret(init_cfg["sidecar_token"])
    try:
        configure_desktop_logging(init_cfg["logs_dir"])
        install_exception_hooks(proto_stream)
    except Exception as exc:
        emit_protocol_frame(
            proto_stream,
            {
                "v": PROTOCOL_VERSION,
                "req_id": init_cfg["req_id"],
                "type": "fatal",
                "code": "ERR_INIT_FAILED",
                "message": f"Failed to initialize sidecar logging directories: {type(exc).__name__}",
            },
        )
        return 1

    profiles_dir = init_cfg["profiles_dir"] or str(Path(init_cfg["app_data_dir"]) / "profiles")
    app_registry = SharedAppRegistry(Path(init_cfg["app_data_dir"]) / "shared")
    vault_manager = SqlCipherVaultManager(profiles_dir, app_registry)

    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        app_registry.initialize_sync()
        sock.bind(("127.0.0.1", 0))
        sock.listen(128)
        sock.set_inheritable(False)
        bound_port = sock.getsockname()[1]

        desktop_app = create_desktop_app(
            sidecar_token=init_cfg["sidecar_token"],
            expected_host=f"127.0.0.1:{bound_port}",
            app_data_dir=init_cfg["app_data_dir"],
            logs_dir=init_cfg["logs_dir"],
            profiles_dir=profiles_dir,
            vault_manager=vault_manager,
            app_registry=app_registry,
        )

        uv_config = uvicorn.Config(
            desktop_app,
            host="127.0.0.1",
            port=bound_port,
            log_config=build_uvicorn_log_config(init_cfg["logs_dir"]),
            access_log=False,
        )

        def _emit_ready() -> None:
            emit_protocol_frame(
                proto_stream,
                {
                    "v": PROTOCOL_VERSION,
                    "req_id": init_cfg["req_id"],
                    "type": "ready",
                    "port": bound_port,
                    "pid": os.getpid(),
                },
            )

        server = DesktopUvicornServer(uv_config, on_started=_emit_ready)
        _start_control_loop(
            stdin_binary=stdin_binary,
            proto_stream=proto_stream,
            server=server,
            vault_manager=vault_manager,
        )
        server.run(sockets=[sock])
        return 0
    except Exception as exc:
        logger.exception("Desktop sidecar failed during startup")
        emit_protocol_frame(
            proto_stream,
            {
                "v": PROTOCOL_VERSION,
                "req_id": init_cfg["req_id"],
                "type": "fatal",
                "code": "ERR_INIT_FAILED",
                "message": f"Sidecar startup failed: {type(exc).__name__}",
            },
        )
        return 1
    finally:
        set_active_vault_manager(None)
        vault_manager.close_sync()
        app_registry.close_sync()
        try:
            sock.close()
        except OSError:
            pass
        try:
            proto_stream.flush()
        except Exception:
            pass


if __name__ == "__main__":
    sys.exit(main())
