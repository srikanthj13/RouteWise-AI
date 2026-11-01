from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = BACKEND_DIR / ".env"
TRASH_ENV_FILE = BACKEND_DIR.parent / "trash" / "backend" / ".env"


class Settings(BaseSettings):
    app_name: str = "RouteWise AI API"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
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

    model_config = SettingsConfigDict(
        env_file=(str(ENV_FILE), str(TRASH_ENV_FILE), ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
