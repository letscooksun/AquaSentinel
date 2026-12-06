from datetime import datetime, timezone
import numpy as np
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models.entities import (
    Alert,
    BaselineProfile,
    Pipeline,
    Sensor,
    SensorReading,
)
from app.schemas.telemetry import ReadingIngestRequest
from app.services.telemetry_service import capture_baseline_for_device, ingest_reading

DEMO_PIPELINE_ID = "DEMO-PIPE-01"
DEMO_DEVICE_ID = "DEMO-AS-01"


def ensure_demo_fixtures(db: Session) -> None:
    pipeline = db.get(Pipeline, DEMO_PIPELINE_ID)
    if pipeline is None:
        pipeline = Pipeline(
            pipeline_id=DEMO_PIPELINE_ID,
            name="Simulated Sector B Main (DEMO)",
            material="Ductile Iron",
            diameter_mm=150.0,
            installation_notes="DEMO DATA — Simulated pipeline record for offline platform testing.",
            data_source="demo",
        )
        db.add(pipeline)
        db.flush()

    sensor = db.get(Sensor, DEMO_DEVICE_ID)
    if sensor is None:
        sensor = Sensor(
            device_id=DEMO_DEVICE_ID,
            name="Simulated Piezo Node (DEMO)",
            pipeline_id=DEMO_PIPELINE_ID,
            sampling_rate_hz=1000,
            signal_unit="raw_adc_counts",
            is_calibrated=False,
            location_description="DEMO DATA — Not connected to physical ESP32 hardware",
            firmware_version="demo-simulator",
            data_source="demo",
        )
        db.add(sensor)
        db.commit()

    baseline = db.execute(
        select(BaselineProfile).where(
            BaselineProfile.device_id == DEMO_DEVICE_ID,
            BaselineProfile.data_source == "demo",
        )
    ).scalar_one_or_none()

    if baseline is None:
        # Seed a clean normal baseline batch once so normal vs suspicious demo behaviors are clear
        normal_samples = _generate_waveform("normal", sampling_rate=1000, n_samples=256)
        seed_payload = ReadingIngestRequest(
            device_id=DEMO_DEVICE_ID,
            pipeline_id=DEMO_PIPELINE_ID,
            timestamp=datetime.now(timezone.utc),
            sampling_rate=1000,
            samples=normal_samples,
            signal_unit="raw_adc_counts",
            is_calibrated=False,
            firmware_version="demo-simulator",
        )
        ingest_reading(db, seed_payload, data_source="demo")
        capture_baseline_for_device(db, DEMO_DEVICE_ID, data_source="demo")


def _generate_waveform(scenario: str, sampling_rate: int = 1000, n_samples: int = 256) -> list[float]:
    rng = np.random.default_rng()
    if scenario == "uncertain":
        # Intentionally short batch below min_fft_samples
        t = np.arange(24) / sampling_rate
        sig = 2048.0 + 18.0 * np.sin(2 * np.pi * 120.0 * t) + rng.normal(0, 2.5, size=24)
        return [round(float(x), 3) for x in sig]

    t = np.arange(n_samples) / sampling_rate
    if scenario == "suspicious":
        # Elevated amplitude + shifted high-frequency energy (~360 Hz)
        sig = (
            2048.0
            + 65.0 * np.sin(2 * np.pi * 360.0 * t)
            + 28.0 * np.sin(2 * np.pi * 180.0 * t)
            + rng.normal(0, 12.0, size=n_samples)
        )
    else:
        # Normal steady flow baseline (~120 Hz subtle harmonic)
        sig = (
            2048.0
            + 16.0 * np.sin(2 * np.pi * 120.0 * t)
            + 5.0 * np.sin(2 * np.pi * 240.0 * t)
            + rng.normal(0, 3.0, size=n_samples)
        )

    return [round(float(x), 3) for x in sig]


def simulate_demo_batch(db: Session, scenario: str = "normal") -> tuple[dict, dict | None]:
    ensure_demo_fixtures(db)
    samples = _generate_waveform(scenario)
    payload = ReadingIngestRequest(
        device_id=DEMO_DEVICE_ID,
        pipeline_id=DEMO_PIPELINE_ID,
        timestamp=datetime.now(timezone.utc),
        sampling_rate=1000,
        samples=samples,
        signal_unit="raw_adc_counts",
        is_calibrated=False,
        firmware_version="demo-simulator",
    )
    return ingest_reading(db, payload, data_source="demo")


def clear_demo_records(db: Session) -> None:
    db.execute(delete(Alert).where(Alert.data_source == "demo"))
    db.execute(delete(SensorReading).where(SensorReading.data_source == "demo"))
    db.execute(delete(BaselineProfile).where(BaselineProfile.data_source == "demo"))
    db.execute(delete(Sensor).where(Sensor.data_source == "demo"))
    db.execute(delete(Pipeline).where(Pipeline.data_source == "demo"))
    db.commit()
