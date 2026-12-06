from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import Alert
from app.schemas.telemetry import AlertResponse, AlertUpdateRequest, DataSourceType
from app.services.telemetry_service import ensure_defaults, serialize_alert
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("", response_model=list[AlertResponse])
def list_alerts(
    device_id: str | None = Query(default=None),
    investigation_status: str | None = Query(default=None),
    data_source: DataSourceType | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    config, _ = ensure_defaults(db)
    source = data_source or config.data_source_mode

    stmt = select(Alert).where(Alert.data_source == source)
    if device_id:
        stmt = stmt.where(Alert.device_id == device_id)
    if investigation_status:
        stmt = stmt.where(Alert.investigation_status == investigation_status)

    rows = db.execute(
        stmt.order_by(desc(Alert.detected_at), desc(Alert.id)).limit(limit)
    ).scalars().all()
    return [serialize_alert(a) for a in rows]


@router.patch("/{alert_id}", response_model=AlertResponse)
async def update_alert(
    alert_id: int,
    payload: AlertUpdateRequest,
    db: Session = Depends(get_db),
):
    alert = db.get(Alert, alert_id)
    if alert is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Alert #{alert_id} not found.",
        )

    alert.investigation_status = payload.investigation_status
    if payload.investigation_notes is not None:
        alert.investigation_notes = payload.investigation_notes
    alert.acknowledged = payload.acknowledged
    if payload.acknowledged and alert.acknowledged_at is None:
        alert.acknowledged_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(alert)

    serialized = serialize_alert(alert)
    await ws_manager.broadcast({"event": "alert_updated", "data": serialized})
    return serialized
