"""
Statistics API — aggregated KPIs for the dashboard.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models.models import Incident, Worker, Machine, Permit, SensorData
from app.schemas.schemas import StatisticsResponse

router = APIRouter(prefix="/statistics", tags=["Statistics"])


@router.get("", response_model=StatisticsResponse)
def get_statistics(db: Session = Depends(get_db)):
    total_incidents = db.query(Incident).count()
    open_incidents = db.query(Incident).filter(Incident.status == "OPEN").count()
    resolved_incidents = db.query(Incident).filter(Incident.status == "RESOLVED").count()
    critical_incidents = db.query(Incident).filter(Incident.severity == "CRITICAL").count()

    avg_risk = db.query(func.avg(SensorData.risk_score)).scalar() or 0.0

    active_permits = db.query(Permit).filter(Permit.status == "ACTIVE").count()
    total_workers = db.query(Worker).filter(Worker.status == "ACTIVE").count()
    machines_operational = db.query(Machine).filter(Machine.status == "OPERATIONAL").count()
    machines_fault = db.query(Machine).filter(Machine.status.in_(["FAULT", "MAINTENANCE"])).count()

    # Safety score: starts at 100, deducted for open/critical incidents and avg risk
    safety_score = max(0, 100 - (open_incidents * 3) - (critical_incidents * 8) - (avg_risk * 0.2))

    return StatisticsResponse(
        total_incidents=total_incidents,
        open_incidents=open_incidents,
        resolved_incidents=resolved_incidents,
        critical_incidents=critical_incidents,
        avg_risk_score=round(float(avg_risk), 1),
        active_permits=active_permits,
        total_workers=total_workers,
        machines_operational=machines_operational,
        machines_fault=machines_fault,
        safety_score=round(safety_score, 1),
    )
