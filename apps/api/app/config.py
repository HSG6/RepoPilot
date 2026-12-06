import re
from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(Path(__file__).resolve().parents[2] / ".env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "RepoPilot API"
    app_env: str = "development"
    api_base_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:5173"
    database_url: str = "sqlite:///./repopilot.db"
    session_secret: str = "development-only-change-this-secret-123456789"
    token_encryption_key: str = "development-only-token-key-change-me"
    cors_origins: str = "http://localhost:5173"
    trusted_proxy_hops: int = 0
    log_level: str = "INFO"

    github_client_id: str = ""
    github_client_secret: str = ""
    github_redirect_uri: str = "http://localhost:8000/api/v1/auth/github/callback"
    github_oauth_scopes: str = "read:user user:email"
    github_api_url: str = "https://api.github.com"
    github_web_url: str = "https://github.com"
    github_enterprise: bool = False

    ai_provider: str = "openai-compatible"
    ai_api_base_url: str = "https://api.openai.com/v1"
    ai_api_key: str = ""
    ai_model: str = ""
    ai_max_content_chars: int = Field(default=12_000, ge=100, le=100_000)

    redis_url: str = ""
    cache_ttl_seconds: int = Field(default=120, ge=10, le=86_400)
    rate_limit_per_minute: int = Field(default=120, ge=10, le=10_000)

    @field_validator("github_oauth_scopes")
    @classmethod
    def validate_scopes(cls, value: str) -> str:
        allowed = {
            "read:user",
            "user:email",
            "repo",
            "read:org",
            "public_repo",
        }
        scopes = {item.strip() for item in re.split(r"[\s,]+", value) if item.strip()}
        invalid = scopes - allowed
        if invalid:
            raise ValueError(f"unsupported GitHub OAuth scopes: {', '.join(sorted(invalid))}")
        return " ".join(sorted(scopes))

    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip().rstrip("/") for item in self.cors_origins.split(",") if item.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def secure_cookies(self) -> bool:
        return self.is_production or self.frontend_url.startswith("https://")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
