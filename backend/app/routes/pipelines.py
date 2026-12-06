from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import Pipeline, Sensor, SensorReading
from app.schemas.telemetry import (
    DataSourceType,
    PipelineCreateRequest,
    PipelineResponse,
)
from app.services.telemetry_service import create_pipeline, ensure_defaults

router = APIRouter(prefix="/api/pipelines", tags=["pipelines"])


def _compute_pipeline_status(db: Session, pipeline_id: str, source: str) -> tuple[int, str]:
    sensors = db.execute(
        select(Sensor).where(
            Sensor.pipeline_id == pipeline_id,
            Sensor.data_source == source,
        )
    ).scalars().all()

    latest_readings = db.execute(
        select(SensorReading)
        .where(
            SensorReading.pipeline_id == pipeline_id,
            SensorReading.data_source == source,
        )
        .order_by(desc(SensorReading.timestamp), desc(SensorReading.id))
        .limit(10)
    ).scalars().all()

    if not sensors or not latest_readings:
        return len(sensors), "UNCERTAIN"
    if any(r.classification == "SUSPICIOUS" for r in latest_readings[:3]):
        return len(sensors), "SUSPICIOUS"
    if latest_readings[0].classification == "NORMAL":
        return len(sensors), "NORMAL"
    return len(sensors), "UNCERTAIN"


@router.get("", response_model=list[PipelineResponse])
def list_pipelines(
    data_source: DataSourceType | None = Query(default=None),
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    source = data_source or config.data_source_mode
    rows = db.execute(
        select(Pipeline)
        .where(Pipeline.data_source == source)
        .order_by(Pipeline.created_at.desc())
    ).scalars().all()

    result = []
    for p in rows:
        sensor_count, mon_status = _compute_pipeline_status(db, p.pipeline_id, source)
        result.append(
            {
                "pipeline_id": p.pipeline_id,
                "name": p.name,
                "material": p.material,
                "diameter_mm": p.diameter_mm,
                "installation_notes": p.installation_notes,
                "data_source": p.data_source,
                "sensor_count": sensor_count,
                "monitoring_status": mon_status,
                "created_at": p.created_at,
                "updated_at": p.updated_at,
            }
        )
    return result


@router.post("", response_model=PipelineResponse, status_code=status.HTTP_201_CREATED)
def create_pipeline_endpoint(
    payload: PipelineCreateRequest,
    db: Session = Depends(get_db),
):
    p = create_pipeline(db, payload)
    return {
        "pipeline_id": p.pipeline_id,
        "name": p.name,
        "material": p.material,
        "diameter_mm": p.diameter_mm,
        "installation_notes": p.installation_notes,
        "data_source": p.data_source,
        "sensor_count": 0,
        "monitoring_status": "UNCERTAIN",
        "created_at": p.created_at,
        "updated_at": p.updated_at,
    }
