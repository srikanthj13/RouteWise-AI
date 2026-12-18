import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "RouteWise AI"
    app_env: str = "desktop"
    api_v1_prefix: str = "/api/v1"
    desktop_mode: bool = True
    storage_backend: str = "desktop"
    app_data_dir: str = ""
    logs_dir: str = ""
    openai_api_key: str = ""
    ai_provider: str = "mock"

    @property
    def is_desktop_mode(self) -> bool:
        return self.desktop_mode

    model_config = SettingsConfigDict(
        env_file=None,
        extra="ignore",
    )


def create_desktop_settings() -> Settings:
    """Builds isolated desktop Settings without developer .env or cloud auth settings."""
    return Settings(
        _env_file=None,
        app_env="desktop",
        desktop_mode=True,
        storage_backend=os.environ.get("ROUTEWISE_STORAGE_BACKEND", "desktop"),
        ai_provider="mock",
        openai_api_key="",
    )


settings = create_desktop_settings()
