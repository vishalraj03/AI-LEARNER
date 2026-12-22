from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Voxora AI Speech Coach API"
    whisper_model_size: str = "base"
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    max_audio_size_mb: int = 50
    supabase_url: str = ""
    supabase_service_role_key: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.allowed_origins.split(",") if origin.strip()]

    @property
    def max_audio_bytes(self) -> int:
        return self.max_audio_size_mb * 1024 * 1024

    @property
    def supabase_enabled(self) -> bool:
        return (
            bool(self.supabase_url)
            and bool(self.supabase_service_role_key)
            and "your-project-id" not in self.supabase_url
            and "your-supabase-service-role-key" not in self.supabase_service_role_key
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
