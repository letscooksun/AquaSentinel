from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AquaSentinel"
    app_env: str = "development"
    debug: bool = False

    # Primary PostgreSQL connection string; SQLite fallback for local dev when PostgreSQL is unavailable
    database_url: str = "sqlite:///./aquasentinel_dev.db"
    postgres_fallback_enabled: bool = True

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    data_source_mode: str = "hardware"  # "hardware" | "demo"

    # Configurable monitoring & signal-processing parameters
    device_heartbeat_timeout_seconds: int = 30
    min_fft_samples: int = 64
    default_rms_suspicious_ratio: float = 2.2
    default_peak_suspicious_ratio: float = 2.5
    default_zscore_suspicious_threshold: float = 3.0
    default_spectral_shift_hz_threshold: float = 45.0
    enable_signal_filter: bool = True
    highpass_cutoff_hz: float = 15.0

    # Optional device API key for ESP32 HTTP ingestion
    device_ingest_api_key: str = ""

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
