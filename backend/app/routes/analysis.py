from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import BaselineProfile, Sensor, SensorReading
from app.schemas.telemetry import (
    BaselineCaptureRequest,
    BaselineResponse,
    DataSourceType,
)
from app.services.telemetry_service import (
    capture_baseline_for_device,
    ensure_defaults,
    serialize_reading,
    utcnow,
)

router = APIRouter(prefix="/api", tags=["analysis"])

WINDOW_DELTAS = {
    "15m": timedelta(minutes=15),
    "1h": timedelta(hours=1),
    "6h": timedelta(hours=6),
    "24h": timedelta(hours=24),
}


@router.get("/analysis/{device_id}")
def get_device_analysis(
    device_id: str,
    window: str = Query(default="24h"),
    data_source: DataSourceType | None = Query(default=None),
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    source = data_source or config.data_source_mode

    sensor = db.get(Sensor, device_id)
    if sensor is None or sensor.data_source != source:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensor '{device_id}' not found in '{source}' mode.",
        )

    stmt = select(SensorReading).where(
        SensorReading.device_id == device_id,
        SensorReading.data_source == source,
    )
    if window in WINDOW_DELTAS:
        cutoff = utcnow() - WINDOW_DELTAS[window]
        stmt = stmt.where(SensorReading.timestamp >= cutoff)

    rows = db.execute(
        stmt.order_by(desc(SensorReading.timestamp), desc(SensorReading.id)).limit(100)
    ).scalars().all()

    latest = serialize_reading(rows[0]) if rows else None
    return {
        "device_id": device_id,
        "data_source": source,
        "window": window,
        "reading_count": len(rows),
        "latest_reading": latest,
        "history": [
            {
                "id": r.id,
                "timestamp": r.timestamp.isoformat(),
                "rms": r.features_json.get("rms"),
                "peak_amplitude": r.features_json.get("peak_amplitude"),
                "dominant_frequency_hz": r.features_json.get("dominant_frequency_hz"),
                "classification": r.classification,
            }
            for r in reversed(rows)
        ],
    }


@router.get("/baselines/{device_id}", response_model=BaselineResponse)
def get_device_baseline(
    device_id: str,
    data_source: DataSourceType | None = Query(default=None),
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    source = data_source or config.data_source_mode

    baseline = db.execute(
        select(BaselineProfile).where(
            BaselineProfile.device_id == device_id,
            BaselineProfile.data_source == source,
        )
    ).scalar_one_or_none()

    if baseline is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No baseline profile established for device '{device_id}'.",
        )
    return baseline


@router.post("/baselines/{device_id}/capture", response_model=BaselineResponse)
def capture_device_baseline(
    device_id: str,
    payload: BaselineCaptureRequest,
    db: Session = Depends(get_db),
):
    return capture_baseline_for_device(db, device_id, data_source=payload.data_source)
