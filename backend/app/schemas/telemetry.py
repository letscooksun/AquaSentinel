import math
from datetime import datetime, timezone
from typing import Any, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


DataSourceType = Literal["hardware", "demo"]
InvestigationStatusType = Literal[
    "Suspicious",
    "Uncertain",
    "Resolved after investigation",
]


class PipelineCreateRequest(BaseModel):
    pipeline_id: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=160)
    material: str = Field(default="Ductile Iron", min_length=2, max_length=80)
    diameter_mm: float | None = Field(default=None, gt=0, le=5000)
    installation_notes: str | None = Field(default=None, max_length=1000)
    data_source: DataSourceType = "hardware"


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    pipeline_id: str
    name: str
    material: str
    diameter_mm: float | None = None
    installation_notes: str | None = None
    data_source: str
    sensor_count: int = 0
    monitoring_status: str = "UNCERTAIN"
    created_at: datetime
    updated_at: datetime


class SensorRegisterRequest(BaseModel):
    device_id: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=160)
    pipeline_id: str = Field(..., min_length=2, max_length=64)
    sampling_rate_hz: int = Field(default=1000, ge=10, le=100000)
    signal_unit: str = Field(default="raw_adc_counts", max_length=40)
    is_calibrated: bool = False
    location_description: str | None = Field(default=None, max_length=255)
    firmware_version: str | None = Field(default=None, max_length=64)
    data_source: DataSourceType = "hardware"


class SensorUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    pipeline_id: str | None = Field(default=None, min_length=2, max_length=64)
    sampling_rate_hz: int | None = Field(default=None, ge=10, le=100000)
    signal_unit: str | None = Field(default=None, max_length=40)
    is_calibrated: bool | None = None
    location_description: str | None = Field(default=None, max_length=255)
    firmware_version: str | None = Field(default=None, max_length=64)


class SensorResponse(BaseModel):
    device_id: str
    name: str
    pipeline_id: str
    sampling_rate_hz: int
    signal_unit: str
    is_calibrated: bool
    location_description: str | None = None
    firmware_version: str | None = None
    data_source: str
    last_seen_at: datetime | None = None
    is_online: bool = False
    is_stale: bool = False
    last_classification: str | None = None
    last_rms: float | None = None
    created_at: datetime
    updated_at: datetime


class ReadingIngestRequest(BaseModel):
    device_id: str = Field(..., min_length=2, max_length=64)
    pipeline_id: str = Field(..., min_length=2, max_length=64)
    timestamp: datetime
    sampling_rate: int = Field(..., ge=10, le=100000)
    samples: list[float] = Field(..., min_length=1, max_length=16384)
    sample_count: int | None = Field(default=None, ge=1)
    signal_unit: str = Field(default="raw_adc_counts", max_length=40)
    is_calibrated: bool = False
    firmware_version: str | None = Field(default=None, max_length=64)

    @field_validator("samples")
    @classmethod
    def validate_finite_samples(cls, values: list[float]) -> list[float]:
        for val in values:
            if not isinstance(val, (int, float)) or not math.isfinite(float(val)):
                raise ValueError("All sample values must be finite numbers (no NaN/Inf).")
        return [float(v) for v in values]

    @field_validator("timestamp")
    @classmethod
    def normalize_timestamp(cls, ts: datetime) -> datetime:
        if ts.tzinfo is None:
            return ts.replace(tzinfo=timezone.utc)
        return ts.astimezone(timezone.utc)

    @model_validator(mode="after")
    def validate_sample_count_matches(self):
        if self.sample_count is not None and self.sample_count != len(self.samples):
            raise ValueError(
                f"sample_count ({self.sample_count}) does not match len(samples) ({len(self.samples)})."
            )
        return self


class ReadingResponse(BaseModel):
    id: int
    device_id: str
    pipeline_id: str
    timestamp: datetime
    received_at: datetime
    sampling_rate: int
    sample_count: int
    signal_unit: str
    is_calibrated: bool
    raw_samples: list[float]
    filtered_samples: list[float] | None = None
    filter_applied: str | None = None
    features: dict[str, Any]
    fft_spectrum: list[dict[str, float]]
    baseline_comparison: dict[str, Any]
    classification: str
    anomaly_explanation: str
    data_source: str


class AlertResponse(BaseModel):
    id: int
    reading_id: int | None = None
    device_id: str
    pipeline_id: str
    detected_at: datetime
    severity: str
    classification: str
    observed_anomaly: str
    reason: str
    investigation_status: str
    investigation_notes: str | None = None
    acknowledged: bool
    acknowledged_at: datetime | None = None
    data_source: str


class AlertUpdateRequest(BaseModel):
    investigation_status: InvestigationStatusType
    investigation_notes: str | None = Field(default=None, max_length=1500)
    acknowledged: bool = True


class BaselineResponse(BaseModel):
    device_id: str
    data_source: str
    baseline_rms: float
    baseline_std: float
    baseline_peak: float
    baseline_peak_to_peak: float
    baseline_dominant_freq_hz: float | None = None
    baseline_spectral_centroid_hz: float | None = None
    rms_std_spread: float
    sample_batches_count: int
    created_at: datetime
    updated_at: datetime


class BaselineCaptureRequest(BaseModel):
    data_source: DataSourceType = "hardware"


class SettingsResponse(BaseModel):
    data_source_mode: DataSourceType
    heartbeat_timeout_seconds: int
    min_fft_samples: int
    rms_suspicious_ratio: float
    peak_suspicious_ratio: float
    zscore_suspicious_threshold: float
    spectral_shift_hz_threshold: float
    enable_signal_filter: bool
    highpass_cutoff_hz: float
    operator_name: str
    operator_email: str
    operator_role: str
    notify_on_suspicious: bool
    notify_on_uncertain: bool


class SettingsUpdateRequest(BaseModel):
    data_source_mode: DataSourceType | None = None
    heartbeat_timeout_seconds: int | None = Field(default=None, ge=5, le=3600)
    min_fft_samples: int | None = Field(default=None, ge=16, le=4096)
    rms_suspicious_ratio: float | None = Field(default=None, gt=1.0, le=20.0)
    peak_suspicious_ratio: float | None = Field(default=None, gt=1.0, le=20.0)
    zscore_suspicious_threshold: float | None = Field(default=None, gt=0.5, le=20.0)
    spectral_shift_hz_threshold: float | None = Field(default=None, gt=1.0, le=5000.0)
    enable_signal_filter: bool | None = None
    highpass_cutoff_hz: float | None = Field(default=None, gt=0.1, le=5000.0)
    operator_name: str | None = Field(default=None, min_length=1, max_length=120)
    operator_email: str | None = Field(default=None, min_length=3, max_length=200)
    operator_role: str | None = Field(default=None, min_length=2, max_length=80)
    notify_on_suspicious: bool | None = None
    notify_on_uncertain: bool | None = None


class DemoSimulateRequest(BaseModel):
    scenario: Literal["normal", "suspicious", "uncertain"] = "normal"
