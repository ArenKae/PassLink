# API configuration, loaded from environment variables / .env.
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    api_key: str
    encryption_key: str
    mongo_uri: str = "mongodb://localhost:27017"
    mongo_db_name: str = "passlink"
    cors_origins: str = ""
    # Ceiling on the raw file size (before client-side packing/encryption).
    # files.py derives the actual base64 wire-size limit from this, adding
    # margin for AES-GCM overhead and the packed filename/mimetype header.
    max_file_size_bytes: int = 10_485_760

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)


settings = Settings()
