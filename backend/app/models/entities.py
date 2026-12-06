from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    JSON,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(120), default="Field Operator")
    email: Mapped[str] = mapped_column(String(200), default="operator@aquasentinel.local")
    role: Mapped[str] = mapped_column(String(80), default="Pipeline Engineer")
    notify_on_suspicious: Mapped[bool] = mapped_column(Boolean, default=True)
    notify_on_uncertain: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class SystemConfig(Base):
    __tablename__ = "system_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    data_source_mode: Mapped[str] = mapped_column(String(20), default="hardware")
    heartbeat_timeout_seconds: Mapped[int] = mapped_column(Integer, default=30)
    min_fft_samples: Mapped[int] = mapped_column(Integer, default=64)
    rms_suspicious_ratio: Mapped[float] = mapped_column(Float, default=2.2)
    peak_suspicious_ratio: Mapped[float] = mapped_column(Float, default=2.5)
    zscore_suspicious_threshold: Mapped[float] = mapped_column(Float, default=3.0)
    spectral_shift_hz_threshold: Mapped[float] = mapped_column(Float, default=45.0)
    enable_signal_filter: Mapped[bool] = mapped_column(Boolean, default=True)
    highpass_cutoff_hz: Mapped[float] = mapped_column(Float, default=15.0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class Pipeline(Base):
    __tablename__ = "pipelines"

    pipeline_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    material: Mapped[str] = mapped_column(String(80), nullable=False, default="Ductile Iron")
    diameter_mm: Mapped[float | None] = mapped_column(Float, nullable=True)
    installation_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    data_source: Mapped[str] = mapped_column(String(20), nullable=False, default="hardware", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )

    sensors: Mapped[list["Sensor"]] = relationship("Sensor", back_populates="pipeline")


class Sensor(Base):
    __tablename__ = "sensors"

    device_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    pipeline_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("pipelines.pipeline_id"), nullable=False, index=True
    )
    sampling_rate_hz: Mapped[int] = mapped_column(Integer, default=1000)
    signal_unit: Mapped[str] = mapped_column(String(40), default="raw_adc_counts")
    is_calibrated: Mapped[bool] = mapped_column(Boolean, default=False)
    location_description: Mapped[str | None] = mapped_column(String(255), nullable=True)
    firmware_version: Mapped[str | None] = mapped_column(String(64), nullable=True)
    data_source: Mapped[str] = mapped_column(String(20), nullable=False, default="hardware", index=True)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )

    pipeline: Mapped["Pipeline"] = relationship("Pipeline", back_populates="sensors")
    readings: Mapped[list["SensorReading"]] = relationship("SensorReading", back_populates="sensor")
    baseline: Mapped["BaselineProfile | None"] = relationship(
        "BaselineProfile", back_populates="sensor", uselist=False
    )


class SensorReading(Base):
    __tablename__ = "sensor_readings"
    __table_args__ = (
        Index("ix_readings_device_ts", "device_id", "timestamp"),
        Index("ix_readings_source_ts", "data_source", "timestamp"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    device_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("sensors.device_id"), nullable=False, index=True
    )
    pipeline_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("pipelines.pipeline_id"), nullable=False, index=True
    )
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    received_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    sampling_rate: Mapped[int] = mapped_column(Integer, nullable=False)
    sample_count: Mapped[int] = mapped_column(Integer, nullable=False)
    signal_unit: Mapped[str] = mapped_column(String(40), default="raw_adc_counts")
    is_calibrated: Mapped[bool] = mapped_column(Boolean, default=False)

    raw_samples_json: Mapped[list] = mapped_column(JSON, nullable=False)
    filtered_samples_json: Mapped[list | None] = mapped_column(JSON, nullable=True)
    filter_applied: Mapped[str | None] = mapped_column(String(120), nullable=True)

    features_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    fft_spectrum_json: Mapped[list] = mapped_column(JSON, nullable=False)
    baseline_comparison_json: Mapped[dict] = mapped_column(JSON, nullable=False)

    classification: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    anomaly_explanation: Mapped[str] = mapped_column(Text, nullable=False)
    data_source: Mapped[str] = mapped_column(String(20), nullable=False, default="hardware", index=True)

    sensor: Mapped["Sensor"] = relationship("Sensor", back_populates="readings")


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    reading_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("sensor_readings.id"), nullable=True
    )
    device_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("sensors.device_id"), nullable=False, index=True
    )
    pipeline_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("pipelines.pipeline_id"), nullable=False, index=True
    )
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    severity: Mapped[str] = mapped_column(String(20), nullable=False, default="medium")
    classification: Mapped[str] = mapped_column(String(24), nullable=False)
    observed_anomaly: Mapped[str] = mapped_column(String(160), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    investigation_status: Mapped[str] = mapped_column(
        String(48), nullable=False, default="Suspicious", index=True
    )
    investigation_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    acknowledged: Mapped[bool] = mapped_column(Boolean, default=False)
    acknowledged_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    data_source: Mapped[str] = mapped_column(String(20), nullable=False, default="hardware", index=True)


class BaselineProfile(Base):
    __tablename__ = "baseline_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    device_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("sensors.device_id"), nullable=False, unique=True, index=True
    )
    data_source: Mapped[str] = mapped_column(String(20), nullable=False, default="hardware", index=True)
    baseline_rms: Mapped[float] = mapped_column(Float, nullable=False)
    baseline_std: Mapped[float] = mapped_column(Float, nullable=False)
    baseline_peak: Mapped[float] = mapped_column(Float, nullable=False)
    baseline_peak_to_peak: Mapped[float] = mapped_column(Float, nullable=False)
    baseline_dominant_freq_hz: Mapped[float | None] = mapped_column(Float, nullable=True)
    baseline_spectral_centroid_hz: Mapped[float | None] = mapped_column(Float, nullable=True)
    rms_std_spread: Mapped[float] = mapped_column(Float, default=0.05)
    sample_batches_count: Mapped[int] = mapped_column(Integer, default=1)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )

    sensor: Mapped["Sensor"] = relationship("Sensor", back_populates="baseline")
