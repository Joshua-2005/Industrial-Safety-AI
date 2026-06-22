from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    APP_NAME: str = "Industrial Safety Intelligence Platform"
    API_VERSION: str = "v1"
    DEBUG: bool = True

    DATABASE_URL: str = "sqlite:///./industrial_safety.db"
    SECRET_KEY: str = "change-me-in-production"

    GEMINI_API_KEY: str = ""
    SENSOR_UPDATE_INTERVAL: int = 3

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10 MB

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",")]

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
