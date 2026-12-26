from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="AI_PLATFORM_", env_file=".env", extra="ignore")

    environment: str = "development"
    service_name: str = "agrimap-ai-platform"
    version: str = "0.1.0"
    host: str = "127.0.0.1"
    port: int = 8010
    log_level: str = "INFO"
    internal_service_secret: str = "change-me-in-production"
    allowed_origins: str = "http://127.0.0.1:3000,http://localhost:3000"


settings = Settings()
