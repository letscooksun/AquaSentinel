from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import Sensor
from app.schemas.telemetry import (
    DataSourceType,
    SensorRegisterRequest,
    SensorResponse,
    SensorUpdateRequest,
)
from app.services.telemetry_service import (
    ensure_defaults,
    register_sensor,
    serialize_sensor,
    update_sensor,
)

router = APIRouter(prefix="/api/sensors", tags=["sensors"])


@router.post("/register", response_model=SensorResponse, status_code=status.HTTP_201_CREATED)
def register_sensor_endpoint(
    payload: SensorRegisterRequest,
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    sensor = register_sensor(db, payload)
    return serialize_sensor(db, sensor, config.heartbeat_timeout_seconds)


@router.get("", response_model=list[SensorResponse])
def list_sensors(
    data_source: DataSourceType | None = Query(default=None),
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    source = data_source or config.data_source_mode
    rows = db.execute(
        select(Sensor)
        .where(Sensor.data_source == source)
        .order_by(Sensor.created_at.desc())
    ).scalars().all()
    return [serialize_sensor(db, s, config.heartbeat_timeout_seconds) for s in rows]


@router.get("/{device_id}", response_model=SensorResponse)
def get_sensor_detail(
    device_id: str,
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    sensor = db.get(Sensor, device_id)
    if sensor is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Sensor '{device_id}' not found.",
        )
    return serialize_sensor(db, sensor, config.heartbeat_timeout_seconds)


@router.patch("/{device_id}", response_model=SensorResponse)
def update_sensor_detail(
    device_id: str,
    payload: SensorUpdateRequest,
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    sensor = update_sensor(db, device_id, payload)
    return serialize_sensor(db, sensor, config.heartbeat_timeout_seconds)
