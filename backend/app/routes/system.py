from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database.session import get_database_dialect, get_db
from app.schemas.telemetry import (
    DemoSimulateRequest,
    SettingsResponse,
    SettingsUpdateRequest,
)
from app.services.demo_service import (
    clear_demo_records,
    ensure_demo_fixtures,
    simulate_demo_batch,
)
from app.services.telemetry_service import (
    ensure_defaults,
    serialize_settings,
    update_settings_record,
)
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api", tags=["system"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    config, _ = ensure_defaults(db)
    env_settings = get_settings()
    return {
        "status": "ok",
        "service": env_settings.app_name,
        "environment": env_settings.app_env,
        "database_dialect": get_database_dialect(),
        "data_source_mode": config.data_source_mode,
        "heartbeat_timeout_seconds": config.heartbeat_timeout_seconds,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/settings", response_model=SettingsResponse)
def get_system_settings(db: Session = Depends(get_db)):
    config, user = ensure_defaults(db)
    return serialize_settings(config, user)


@router.put("/settings", response_model=SettingsResponse)
async def update_system_settings(
    payload: SettingsUpdateRequest,
    db: Session = Depends(get_db),
):
    prev_config, _ = ensure_defaults(db)
    prev_mode = prev_config.data_source_mode
    updated = update_settings_record(db, payload)
    if updated["data_source_mode"] == "demo":
        ensure_demo_fixtures(db)
    if updated["data_source_mode"] != prev_mode:
        await ws_manager.broadcast(
            {
                "event": "mode_changed",
                "data": {"data_source_mode": updated["data_source_mode"]},
            }
        )
    return updated


@router.post("/demo/simulate-batch")
async def trigger_demo_simulation(
    payload: DemoSimulateRequest,
    db: Session = Depends(get_db),
):
    reading, alert = simulate_demo_batch(db, scenario=payload.scenario)
    await ws_manager.broadcast(
        {
            "event": "reading_processed",
            "data": reading,
            "alert": alert,
        }
    )
    return {
        "data_source": "demo",
        "scenario": payload.scenario,
        "summary": f"Simulated {payload.scenario} batch ({reading['classification']})",
        "reading": reading,
        "alert": alert,
    }


@router.delete("/demo/clear")
def clear_demo(db: Session = Depends(get_db)):
    clear_demo_records(db)
    return {"status": "cleared", "data_source": "demo"}
