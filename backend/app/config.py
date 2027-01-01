"""Settings, read from environment variables or backend/.env."""

from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    database_url: str
    jwt_secret: str
    access_token_days: int = 7
    storage_dir: Path = Path("storage")
    cors_origins: str = "http://localhost:5173"

    @field_validator("database_url")
    @classmethod
    def use_psycopg(cls, value: str) -> str:
        # Hosts such as Supabase hand out postgres:// or postgresql:// addresses.
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value.removeprefix(prefix)
        return value

    @field_validator("jwt_secret")
    @classmethod
    def secret_is_strong(cls, value: str) -> str:
        if len(value) < 32:
            raise ValueError(
                "JWT_SECRET must be at least 32 characters. Create one with: "
                'python -c "import secrets; print(secrets.token_hex(32))"'
            )
        return value

    @field_validator("storage_dir")
    @classmethod
    def storage_is_absolute(cls, value: Path) -> Path:
        return value if value.is_absolute() else BACKEND_DIR / value


settings = Settings()
