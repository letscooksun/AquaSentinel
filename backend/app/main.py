from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database.session import SessionLocal
from app.routes import alerts, analysis, pipelines, readings, sensors, system, ws
from app.services.telemetry_service import ensure_defaults


@asynccontextmanager
async def lifespan(app: FastAPI):
    with SessionLocal() as db:
        ensure_defaults(db)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="AquaSentinel API",
        description="Real-time water pipeline piezoelectric vibration monitoring & explainable anomaly detection backend.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(system.router)
    app.include_router(sensors.router)
    app.include_router(readings.router)
    app.include_router(pipelines.router)
    app.include_router(alerts.router)
    app.include_router(analysis.router)
    app.include_router(ws.router)

    return app


app = create_app()
