from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.session import get_db
from app.models.entities import SensorReading
from app.schemas.telemetry import (
    DataSourceType,
    ReadingIngestRequest,
    ReadingResponse,
)
from app.services.telemetry_service import (
    ensure_defaults,
    ingest_reading,
    serialize_reading,
)
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/readings", tags=["readings"])


@router.post("", status_code=status.HTTP_201_CREATED)
async def ingest_esp32_reading(
    payload: ReadingIngestRequest,
    x_device_api_key: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if settings.device_ingest_api_key and x_device_api_key != settings.device_ingest_api_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Device-API-Key header.",
        )

    reading, alert = ingest_reading(db, payload, data_source="hardware")
    await ws_manager.broadcast(
        {
            "event": "reading_processed",
            "data": reading,
            "alert": alert,
        }
    )
    return {
        "status": "ingested",
        "reading": reading,
        "alert": alert,
    }


@router.get("", response_model=list[ReadingResponse])
def list_readings(
    device_id: str | None = Query(default=None),
    pipeline_id: str | None = Query(default=None),
    data_source: DataSourceType | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    source = data_source or config.data_source_mode

    stmt = select(SensorReading).where(SensorReading.data_source == source)
    if device_id:
        stmt = stmt.where(SensorReading.device_id == device_id)
    if pipeline_id:
        stmt = stmt.where(SensorReading.pipeline_id == pipeline_id)

    rows = db.execute(
        stmt.order_by(desc(SensorReading.timestamp), desc(SensorReading.id)).limit(limit)
    ).scalars().all()
    return [serialize_reading(r) for r in rows]


@router.get("/latest/{device_id}", response_model=ReadingResponse)
def get_latest_reading(
    device_id: str,
    data_source: DataSourceType | None = Query(default=None),
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    source = data_source or config.data_source_mode

    row = db.execute(
        select(SensorReading)
        .where(
            SensorReading.device_id == device_id,
            SensorReading.data_source == source,
        )
        .order_by(desc(SensorReading.timestamp), desc(SensorReading.id))
        .limit(1)
    ).scalar_one_or_none()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No readings found for device '{device_id}' in '{source}' mode.",
        )
    return serialize_reading(row)
