import json

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Conversor Online API"
    app_version: str = "0.2.0"
    app_env: str = "development"

    database_url: str = "sqlite:///./app.db"
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])

    max_file_size_mb: int = 25
    upload_dir: str = "storage/uploads"
    converted_dir: str = "storage/converted"
    token_ttl_minutes: int = 60
    log_dir: str = "logs"
    log_level: str = "INFO"

    model_config = SettingsConfigDict(env_file=".env", env_prefix="", case_sensitive=False)

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> object:
        if isinstance(value, str):
            try:
                loaded = json.loads(value)
                if isinstance(loaded, list):
                    return loaded
            except json.JSONDecodeError:
                return [item.strip() for item in value.split(",") if item.strip()]
        return value


settings = Settings()
