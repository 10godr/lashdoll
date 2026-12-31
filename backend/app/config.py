from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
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
    # Remitente. Su dominio tiene que estar verificado en el servicio de correo.
    mail_from: str | None = None
    # Recibe los códigos de alta de administradores y los avisos de inicio de sesión.
    admin_email: str | None = None

    @field_validator("database_url", "database_url_direct", "test_database_url")
    @classmethod
    def use_psycopg(cls, value: str | None) -> str | None:
        # Supabase da la dirección como postgresql://; SQLAlchemy necesita saber el driver.
        if value and value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        return value or None


@lru_cache
def get_settings() -> Settings:
    return Settings()
