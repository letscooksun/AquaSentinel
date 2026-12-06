import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.config import get_settings

logger = logging.getLogger("aquasentinel.database")


class Base(DeclarativeBase):
    pass


def _build_engine():
    settings = get_settings()
    target_url = settings.database_url

    if target_url.startswith("postgresql"):
        try:
            pg_engine = create_engine(target_url, pool_pre_ping=True)
            with pg_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Connected to PostgreSQL database.")
            return pg_engine
        except Exception as exc:
            if not settings.postgres_fallback_enabled:
                raise
            logger.warning(
                "PostgreSQL unavailable (%s); falling back to local SQLite development database.",
                exc,
            )
            target_url = "sqlite:///./aquasentinel_dev.db"

    connect_args = {"check_same_thread": False} if target_url.startswith("sqlite") else {}
    return create_engine(target_url, connect_args=connect_args, pool_pre_ping=True)


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_database_dialect() -> str:
    return engine.dialect.name
