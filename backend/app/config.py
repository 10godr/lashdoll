from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # En Vercel las variables vienen del entorno; en local, de backend/.env.
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parent.parent / ".env",
        extra="ignore",
    )

    database_url: str | None = None
    database_url_direct: str | None = None
    test_database_url: str | None = None

    jwt_secret: str | None = None
    cookie_secure: bool = True
    # 400 días es el máximo que aceptan los navegadores; se renueva al usar el panel.
    session_days: int = 400

    visit_cooldown_seconds: int = 600

    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None
    # Recibe los códigos de alta de administradores y los avisos de inicio de sesión.
    admin_email: str | None = None


@lru_cache
def get_settings() -> Settings:
    return Settings()
