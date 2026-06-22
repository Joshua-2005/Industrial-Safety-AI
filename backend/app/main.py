"""
Industrial Safety Intelligence Platform — FastAPI Application Entry Point
"""
import os
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from app.core.config import settings
from app.database.database import Base, engine, SessionLocal
from app.database.seeder import seed_database
from app.api import (
    sensors_router, risk_router, incidents_router,
    workers_router, statistics_router, chat_router, reports_router,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ── Background Scheduler ─────────────────────────────────────────────────────
scheduler = AsyncIOScheduler()


def _run_sensor_simulation():
    """Callback for the sensor simulator background job."""
    from app.services.sensor_simulator import simulate_and_store
    db = SessionLocal()
    try:
        simulate_and_store(db)
    except Exception as e:
        logger.error(f"Sensor simulation error: {e}")
    finally:
        db.close()


# ── Lifespan ─────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("[START] Starting Industrial Safety Intelligence Platform...")

    # Create DB tables
    Base.metadata.create_all(bind=engine)
    logger.info("[OK] Database tables created")

    # Create required directories
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs("reports", exist_ok=True)

    # Seed database
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()

    # Start sensor simulator
    scheduler.add_job(
        _run_sensor_simulation,
        trigger=IntervalTrigger(seconds=settings.SENSOR_UPDATE_INTERVAL),
        id="sensor_simulator",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(f"[OK] Sensor simulator started (every {settings.SENSOR_UPDATE_INTERVAL}s)")

    yield

    # Shutdown
    scheduler.shutdown(wait=False)
    logger.info("[STOP] Application shutdown complete")


# ── App Instance ─────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="AI-powered industrial safety monitoring and accident prediction platform",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(sensors_router)
app.include_router(risk_router)
app.include_router(incidents_router)
app.include_router(workers_router)
app.include_router(statistics_router)
app.include_router(chat_router)
app.include_router(reports_router)


# ── Health Check ─────────────────────────────────────────────────────────────
@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "version": "1.0.0",
    }


@app.get("/", tags=["System"])
def root():
    return {"message": "Industrial Safety Intelligence Platform API", "docs": "/api/docs"}
