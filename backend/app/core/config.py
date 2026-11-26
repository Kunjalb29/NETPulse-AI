import os
from pydantic_settings import BaseSettings
from typing import List


def _default_db_url() -> str:
    if os.environ.get("VERCEL"):
        return "sqlite:////tmp/netpulse.db"
    return "postgresql://netpulse:netpulse123@localhost:5432/netpulse_db"


class Settings(BaseSettings):
    DATABASE_URL: str = _default_db_url()
    SECRET_KEY: str = "netpulse-secret-key-change-in-production-min-32-chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    DEMO_MODE: bool = True
    OPENAI_API_KEY: str = ""
    CORS_ORIGINS: str = "*"
    PROMETHEUS_URL: str = "http://localhost:9090"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",")]

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
