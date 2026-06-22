"""
Sensors API — live readings, history, and per-zone data.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from datetime import datetime, timedelta

from app.database import get_db
from app.models.models import SensorData
from app.schemas.schemas import SensorDataResponse, SensorDataList
from app.services.sensor_simulator import ZONES, generate_sensor_reading
from app.services.risk_engine import RiskEngine

router = APIRouter(prefix="/sensors", tags=["Sensors"])
_risk_engine = RiskEngine()


@router.get("/latest", response_model=List[SensorDataResponse])
def get_latest_sensors(db: Session = Depends(get_db)):
    """Return the latest reading for each zone."""
    results = []
    for zone in ZONES:
        row = (
            db.query(SensorData)
            .filter(SensorData.zone == zone)
            .order_by(desc(SensorData.timestamp))
            .first()
        )
        if row:
            results.append(row)
    return results


@router.get("/history", response_model=SensorDataList)
def get_sensor_history(
    zone: Optional[str] = None,
    minutes: int = Query(60, ge=1, le=1440),
    limit: int = Query(200, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    """Return sensor history for the last N minutes."""
    since = datetime.utcnow() - timedelta(minutes=minutes)
    q = db.query(SensorData).filter(SensorData.timestamp >= since)
    if zone:
        q = q.filter(SensorData.zone == zone)
    rows = q.order_by(desc(SensorData.timestamp)).limit(limit).all()
    return SensorDataList(data=rows, total=len(rows))


@router.get("/zones")
def get_zones():
    """Return list of monitored zones."""
    return {"zones": list(ZONES.keys())}


@router.get("/simulate")
def simulate_one_reading(zone: str = "Zone A - Chemical Plant"):
    """Return a live-simulated reading without storing it."""
    reading = generate_sensor_reading(zone)
    risk = _risk_engine.predict(
        temperature=reading["temperature"],
        gas_level=reading["gas_level"],
        pressure=reading["pressure"],
        humidity=reading["humidity"],
        machine_health=reading["machine_health"],
        permit_status=reading["permit_status"],
    )
    return {**reading, **risk}
