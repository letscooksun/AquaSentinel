from datetime import datetime, timedelta, timezone
from typing import Any
from fastapi import HTTPException, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.entities import (
    Alert,
    BaselineProfile,
    Pipeline,
    Sensor,
    SensorReading,
    SystemConfig,
    User,
)
from app.schemas.telemetry import (
    PipelineCreateRequest,
    ReadingIngestRequest,
    SensorRegisterRequest,
    SensorUpdateRequest,
    SettingsUpdateRequest,
)
from app.signal_processing import (
    BaselineStats,
    SignalProcessingConfig,
    analyze_signal_batch,
)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def ensure_defaults(db: Session) -> tuple[SystemConfig, User]:
    env_settings = get_settings()
    config = db.get(SystemConfig, 1)
    if config is None:
        config = SystemConfig(
            id=1,
            data_source_mode=env_settings.data_source_mode
            if env_settings.data_source_mode in ("hardware", "demo")
            else "hardware",
            heartbeat_timeout_seconds=env_settings.device_heartbeat_timeout_seconds,
            min_fft_samples=env_settings.min_fft_samples,
            rms_suspicious_ratio=env_settings.default_rms_suspicious_ratio,
            peak_suspicious_ratio=env_settings.default_peak_suspicious_ratio,
            zscore_suspicious_threshold=env_settings.default_zscore_suspicious_threshold,
            spectral_shift_hz_threshold=env_settings.default_spectral_shift_hz_threshold,
            enable_signal_filter=env_settings.enable_signal_filter,
            highpass_cutoff_hz=env_settings.highpass_cutoff_hz,
        )
        db.add(config)
        db.commit()
        db.refresh(config)

    user = db.execute(select(User).limit(1)).scalar_one_or_none()
    if user is None:
        user = User(
            name="Field Operator",
            email="operator@aquasentinel.local",
            role="Pipeline Engineer",
            notify_on_suspicious=True,
            notify_on_uncertain=False,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return config, user


def serialize_settings(config: SystemConfig, user: User) -> dict[str, Any]:
    return {
        "data_source_mode": config.data_source_mode,
        "heartbeat_timeout_seconds": config.heartbeat_timeout_seconds,
        "min_fft_samples": config.min_fft_samples,
        "rms_suspicious_ratio": config.rms_suspicious_ratio,
        "peak_suspicious_ratio": config.peak_suspicious_ratio,
        "zscore_suspicious_threshold": config.zscore_suspicious_threshold,
        "spectral_shift_hz_threshold": config.spectral_shift_hz_threshold,
        "enable_signal_filter": config.enable_signal_filter,
        "highpass_cutoff_hz": config.highpass_cutoff_hz,
        "operator_name": user.name,
        "operator_email": user.email,
        "operator_role": user.role,
        "notify_on_suspicious": user.notify_on_suspicious,
        "notify_on_uncertain": user.notify_on_uncertain,
    }


def update_settings_record(db: Session, payload: SettingsUpdateRequest) -> dict[str, Any]:
    config, user = ensure_defaults(db)
    data = payload.model_dump(exclude_none=True)

    config_fields = {
        "data_source_mode",
        "heartbeat_timeout_seconds",
        "min_fft_samples",
        "rms_suspicious_ratio",
        "peak_suspicious_ratio",
        "zscore_suspicious_threshold",
        "spectral_shift_hz_threshold",
        "enable_signal_filter",
        "highpass_cutoff_hz",
    }
    for field in config_fields:
        if field in data:
            setattr(config, field, data[field])

    user_map = {
        "operator_name": "name",
        "operator_email": "email",
        "operator_role": "role",
        "notify_on_suspicious": "notify_on_suspicious",
        "notify_on_uncertain": "notify_on_uncertain",
    }
    for req_field, orm_field in user_map.items():
        if req_field in data:
            setattr(user, orm_field, data[req_field])

    db.commit()
    db.refresh(config)
    db.refresh(user)
    return serialize_settings(config, user)


def compute_sensor_online_state(
    last_seen_at: datetime | None,
    timeout_seconds: int,
) -> tuple[bool, bool]:
    if last_seen_at is None:
        return False, False
    last_utc = _as_utc(last_seen_at)
    age = (utcnow() - last_utc).total_seconds()
    if age <= timeout_seconds:
        return True, False
    return False, True


def serialize_sensor(db: Session, sensor: Sensor, timeout_seconds: int) -> dict[str, Any]:
    is_online, is_stale = compute_sensor_online_state(sensor.last_seen_at, timeout_seconds)
    latest = db.execute(
        select(SensorReading)
        .where(
            SensorReading.device_id == sensor.device_id,
            SensorReading.data_source == sensor.data_source,
        )
        .order_by(desc(SensorReading.timestamp), desc(SensorReading.id))
        .limit(1)
    ).scalar_one_or_none()

    return {
        "device_id": sensor.device_id,
        "name": sensor.name,
        "pipeline_id": sensor.pipeline_id,
        "sampling_rate_hz": sensor.sampling_rate_hz,
        "signal_unit": sensor.signal_unit,
        "is_calibrated": sensor.is_calibrated,
        "location_description": sensor.location_description,
        "firmware_version": sensor.firmware_version,
        "data_source": sensor.data_source,
        "last_seen_at": sensor.last_seen_at,
        "is_online": is_online,
        "is_stale": is_stale,
        "last_classification": latest.classification if latest else None,
        "last_rms": latest.features_json.get("rms") if latest else None,
        "created_at": sensor.created_at,
        "updated_at": sensor.updated_at,
    }


def serialize_reading(reading: SensorReading) -> dict[str, Any]:
    return {
        "id": reading.id,
        "device_id": reading.device_id,
        "pipeline_id": reading.pipeline_id,
        "timestamp": reading.timestamp.isoformat(),
        "received_at": reading.received_at.isoformat(),
        "sampling_rate": reading.sampling_rate,
        "sample_count": reading.sample_count,
        "signal_unit": reading.signal_unit,
        "is_calibrated": reading.is_calibrated,
        "raw_samples": reading.raw_samples_json,
        "filtered_samples": reading.filtered_samples_json,
        "filter_applied": reading.filter_applied,
        "features": reading.features_json,
        "fft_spectrum": reading.fft_spectrum_json,
        "baseline_comparison": reading.baseline_comparison_json,
        "classification": reading.classification,
        "anomaly_explanation": reading.anomaly_explanation,
        "data_source": reading.data_source,
    }


def serialize_alert(alert: Alert) -> dict[str, Any]:
    return {
        "id": alert.id,
        "reading_id": alert.reading_id,
        "device_id": alert.device_id,
        "pipeline_id": alert.pipeline_id,
        "detected_at": alert.detected_at.isoformat(),
        "severity": alert.severity,
        "classification": alert.classification,
        "observed_anomaly": alert.observed_anomaly,
        "reason": alert.reason,
        "investigation_status": alert.investigation_status,
        "investigation_notes": alert.investigation_notes,
        "acknowledged": alert.acknowledged,
        "acknowledged_at": (
            alert.acknowledged_at.isoformat() if alert.acknowledged_at else None
        ),
        "data_source": alert.data_source,
    }


def create_pipeline(db: Session, payload: PipelineCreateRequest) -> Pipeline:
    existing = db.get(Pipeline, payload.pipeline_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Pipeline '{payload.pipeline_id}' already exists.",
        )
    pipeline = Pipeline(**payload.model_dump())
    db.add(pipeline)
    db.commit()
    db.refresh(pipeline)
    return pipeline


def register_sensor(db: Session, payload: SensorRegisterRequest) -> Sensor:
    existing = db.get(Sensor, payload.device_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Sensor '{payload.device_id}' is already registered.",
        )

    pipeline = db.get(Pipeline, payload.pipeline_id)
    if pipeline is None:
        pipeline = Pipeline(
            pipeline_id=payload.pipeline_id,
            name=f"Pipeline {payload.pipeline_id}",
            material="Unspecified",
            installation_notes="Auto-created during sensor registration",
            data_source=payload.data_source,
        )
        db.add(pipeline)
        db.flush()
    elif pipeline.data_source != payload.data_source:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Pipeline '{payload.pipeline_id}' belongs to '{pipeline.data_source}' mode.",
        )

    sensor = Sensor(**payload.model_dump())
    db.add(sensor)
    db.commit()
    db.refresh(sensor)
    return sensor


def update_sensor(
    db: Session, device_id: str, payload: SensorUpdateRequest
) -> Sensor:
    sensor = db.get(Sensor, device_id)
    if sensor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensor '{device_id}' not found.",
        )
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(sensor, k, v)
    db.commit()
    db.refresh(sensor)
    return sensor


def ingest_reading(
    db: Session,
    payload: ReadingIngestRequest,
    data_source: str = "hardware",
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    config, _ = ensure_defaults(db)

    # Guard against future timestamps far ahead of server clock
    now = utcnow()
    if payload.timestamp > now + timedelta(minutes=10):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Reading timestamp is more than 10 minutes in the future.",
        )

    # Check duplicate timestamp for the same device and data source
    duplicate = db.execute(
        select(SensorReading.id).where(
            SensorReading.device_id == payload.device_id,
            SensorReading.timestamp == payload.timestamp,
            SensorReading.data_source == data_source,
        )
    ).scalar_one_or_none()
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Duplicate reading for device '{payload.device_id}' at {payload.timestamp.isoformat()}.",
        )

    # Ensure pipeline & sensor exist and isolate hardware vs demo
    pipeline = db.get(Pipeline, payload.pipeline_id)
    if pipeline is None:
        pipeline = Pipeline(
            pipeline_id=payload.pipeline_id,
            name=f"Pipeline {payload.pipeline_id}",
            material="Unspecified",
            installation_notes="Auto-created on telemetry ingestion",
            data_source=data_source,
        )
        db.add(pipeline)
        db.flush()
    elif pipeline.data_source != data_source:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Pipeline '{payload.pipeline_id}' is isolated to '{pipeline.data_source}' mode.",
        )

    sensor = db.get(Sensor, payload.device_id)
    if sensor is None:
        sensor = Sensor(
            device_id=payload.device_id,
            name=f"ESP32 Node {payload.device_id}",
            pipeline_id=payload.pipeline_id,
            sampling_rate_hz=payload.sampling_rate,
            signal_unit=payload.signal_unit,
            is_calibrated=payload.is_calibrated,
            firmware_version=payload.firmware_version,
            location_description="Auto-registered on first telemetry batch",
            data_source=data_source,
            last_seen_at=now,
        )
        db.add(sensor)
        db.flush()
    else:
        if sensor.data_source != data_source:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Device '{payload.device_id}' is registered under '{sensor.data_source}' mode.",
            )
        sensor.last_seen_at = now
        sensor.sampling_rate_hz = payload.sampling_rate
        if payload.firmware_version:
            sensor.firmware_version = payload.firmware_version

    # Load device baseline if established
    baseline_row = db.execute(
        select(BaselineProfile).where(
            BaselineProfile.device_id == payload.device_id,
            BaselineProfile.data_source == data_source,
        )
    ).scalar_one_or_none()

    baseline_stats = (
        BaselineStats(
            baseline_rms=baseline_row.baseline_rms,
            baseline_std=baseline_row.baseline_std,
            baseline_peak=baseline_row.baseline_peak,
            baseline_peak_to_peak=baseline_row.baseline_peak_to_peak,
            baseline_dominant_freq_hz=baseline_row.baseline_dominant_freq_hz,
            baseline_spectral_centroid_hz=baseline_row.baseline_spectral_centroid_hz,
            rms_std_spread=baseline_row.rms_std_spread,
        )
        if baseline_row is not None
        else None
    )

    sp_config = SignalProcessingConfig(
        min_fft_samples=config.min_fft_samples,
        rms_suspicious_ratio=config.rms_suspicious_ratio,
        peak_suspicious_ratio=config.peak_suspicious_ratio,
        zscore_suspicious_threshold=config.zscore_suspicious_threshold,
        spectral_shift_hz_threshold=config.spectral_shift_hz_threshold,
        enable_signal_filter=config.enable_signal_filter,
        highpass_cutoff_hz=config.highpass_cutoff_hz,
    )

    analysis = analyze_signal_batch(
        samples=payload.samples,
        sampling_rate=payload.sampling_rate,
        config=sp_config,
        baseline=baseline_stats,
    )

    reading = SensorReading(
        device_id=payload.device_id,
        pipeline_id=payload.pipeline_id,
        timestamp=payload.timestamp,
        received_at=now,
        sampling_rate=payload.sampling_rate,
        sample_count=len(payload.samples),
        signal_unit=payload.signal_unit,
        is_calibrated=payload.is_calibrated,
        raw_samples_json=payload.samples,
        filtered_samples_json=analysis["filtered_samples"],
        filter_applied=analysis["filter_applied"],
        features_json=analysis["features"],
        fft_spectrum_json=analysis["fft_spectrum"],
        baseline_comparison_json=analysis["baseline_comparison"],
        classification=analysis["classification"],
        anomaly_explanation=analysis["anomaly_explanation"],
        data_source=data_source,
    )
    db.add(reading)
    db.flush()

    created_alert: Alert | None = None
    if analysis["classification"] in ("SUSPICIOUS", "UNCERTAIN"):
        # Deduplicate repeated "Missing baseline profile" unresolved alerts for the same device
        skip_duplicate_missing_baseline = False
        if analysis["observed_anomaly"] == "Missing baseline profile":
            existing_missing = db.execute(
                select(Alert.id).where(
                    Alert.device_id == payload.device_id,
                    Alert.data_source == data_source,
                    Alert.observed_anomaly == "Missing baseline profile",
                    Alert.investigation_status != "Resolved after investigation",
                )
            ).scalar_one_or_none()
            if existing_missing is not None:
                skip_duplicate_missing_baseline = True

        if not skip_duplicate_missing_baseline:
            inv_status = (
                "Suspicious"
                if analysis["classification"] == "SUSPICIOUS"
                else "Uncertain"
            )
            created_alert = Alert(
                reading_id=reading.id,
                device_id=payload.device_id,
                pipeline_id=payload.pipeline_id,
                detected_at=now,
                severity=analysis["severity"],
                classification=analysis["classification"],
                observed_anomaly=analysis["observed_anomaly"],
                reason=analysis["anomaly_explanation"],
                investigation_status=inv_status,
                acknowledged=False,
                data_source=data_source,
            )
            db.add(created_alert)

    db.commit()
    db.refresh(reading)
    if created_alert is not None:
        db.refresh(created_alert)

    return (
        serialize_reading(reading),
        serialize_alert(created_alert) if created_alert else None,
    )


def capture_baseline_for_device(
    db: Session,
    device_id: str,
    data_source: str = "hardware",
) -> BaselineProfile:
    sensor = db.get(Sensor, device_id)
    if sensor is None or sensor.data_source != data_source:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensor '{device_id}' not found for '{data_source}' mode.",
        )

    readings = db.execute(
        select(SensorReading)
        .where(
            SensorReading.device_id == device_id,
            SensorReading.data_source == data_source,
        )
        .order_by(desc(SensorReading.timestamp), desc(SensorReading.id))
        .limit(10)
    ).scalars().all()

    if not readings:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot establish baseline without at least one received sensor reading.",
        )

    rms_vals = [float(r.features_json.get("rms", 0.0)) for r in readings]
    std_vals = [float(r.features_json.get("std_dev", 0.0)) for r in readings]
    peak_vals = [float(r.features_json.get("peak_amplitude", 0.0)) for r in readings]
    ptp_vals = [float(r.features_json.get("peak_to_peak", 0.0)) for r in readings]
    dom_freqs = [
        float(r.features_json["dominant_frequency_hz"])
        for r in readings
        if r.features_json.get("dominant_frequency_hz") is not None
    ]
    centroids = [
        float(r.features_json["spectral_centroid_hz"])
        for r in readings
        if r.features_json.get("spectral_centroid_hz") is not None
    ]

    mean_rms = sum(rms_vals) / len(rms_vals)
    rms_variance = sum((x - mean_rms) ** 2 for x in rms_vals) / len(rms_vals)
    rms_spread = max(rms_variance ** 0.5, 0.05 * max(mean_rms, 1e-6))

    baseline = db.execute(
        select(BaselineProfile).where(BaselineProfile.device_id == device_id)
    ).scalar_one_or_none()

    if baseline is None:
        baseline = BaselineProfile(
            device_id=device_id,
            data_source=data_source,
            baseline_rms=mean_rms,
            baseline_std=sum(std_vals) / len(std_vals),
            baseline_peak=sum(peak_vals) / len(peak_vals),
            baseline_peak_to_peak=sum(ptp_vals) / len(ptp_vals),
            baseline_dominant_freq_hz=(
                sum(dom_freqs) / len(dom_freqs) if dom_freqs else None
            ),
            baseline_spectral_centroid_hz=(
                sum(centroids) / len(centroids) if centroids else None
            ),
            rms_std_spread=rms_spread,
            sample_batches_count=len(readings),
        )
        db.add(baseline)
    else:
        baseline.data_source = data_source
        baseline.baseline_rms = mean_rms
        baseline.baseline_std = sum(std_vals) / len(std_vals)
        baseline.baseline_peak = sum(peak_vals) / len(peak_vals)
        baseline.baseline_peak_to_peak = sum(ptp_vals) / len(ptp_vals)
        baseline.baseline_dominant_freq_hz = (
            sum(dom_freqs) / len(dom_freqs) if dom_freqs else None
        )
        baseline.baseline_spectral_centroid_hz = (
            sum(centroids) / len(centroids) if centroids else None
        )
        baseline.rms_std_spread = rms_spread
        baseline.sample_batches_count = len(readings)

    db.commit()
    db.refresh(baseline)
    return baseline
