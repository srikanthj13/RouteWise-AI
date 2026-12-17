import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = BACKEND_DIR / ".env"
TRASH_ENV_FILE = BACKEND_DIR.parent / "trash" / "backend" / ".env"


def _is_truthy(value: str | None) -> bool:
    return (value or "").strip().lower() in {"1", "true", "yes", "on"}


class Settings(BaseSettings):
    app_name: str = "RouteWise AI API"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    desktop_mode: bool = False
    storage_backend: str = "mongo"
    app_data_dir: str = ""
    logs_dir: str = ""
    frontend_origin: str = "http://localhost:5173"
    openai_api_key: str = ""
    ai_provider: str = "mock"
    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "routewise_ai"

    # Brevo Transactional Email API Settings
    brevo_api_key: str = ""
    brevo_sender_email: str = "airoutewise@gmail.com"
    brevo_sender_name: str = "RouteWise AI"

    # SMTP Fallback Settings
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = "noreply@routewise.ai"
    smtp_from_name: str = "RouteWise AI"
    smtp_tls: bool = True

    # Auth & OTP Settings
    otp_expire_minutes: int = 5
    otp_resend_cooldown_seconds: int = 60
    otp_max_attempts: int = 5
    session_secret: str = ""

    @property
    def is_desktop_mode(self) -> bool:
        return self.desktop_mode

    model_config = SettingsConfigDict(
        env_file=(str(ENV_FILE), str(TRASH_ENV_FILE), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


def create_desktop_settings() -> Settings:
    """Builds desktop Settings without loading developer .env or cloud defaults."""
    return Settings(
        _env_file=None,
        app_env="desktop",
        desktop_mode=True,
        storage_backend=os.environ.get("ROUTEWISE_STORAGE_BACKEND", "desktop"),
        ai_provider="mock",
        openai_api_key="",
        mongodb_uri="",
        brevo_api_key="",
        smtp_host="",
        smtp_user="",
        smtp_password="",
        session_secret="",
    )


settings = (
    create_desktop_settings()
    if _is_truthy(os.environ.get("ROUTEWISE_DESKTOP_MODE"))
    else Settings()
)
