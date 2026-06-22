"""
Incidents API.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import Optional
from datetime import datetime

from app.database import get_db
from app.models.models import Incident
from app.schemas.schemas import (
    IncidentCreate, IncidentUpdate, IncidentResponse, IncidentList,
)

router = APIRouter(prefix="/incidents", tags=["Incidents"])


@router.get("", response_model=IncidentList)
def list_incidents(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    zone: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    q = db.query(Incident)
    if status:
        q = q.filter(Incident.status == status.upper())
    if severity:
        q = q.filter(Incident.severity == severity.upper())
    if zone:
        q = q.filter(Incident.zone == zone)
    total = q.count()
    rows = q.order_by(desc(Incident.timestamp)).offset(skip).limit(limit).all()
    return IncidentList(data=rows, total=total)


@router.get("/{incident_id}", response_model=IncidentResponse)
def get_incident(incident_id: int, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return inc


@router.post("", response_model=IncidentResponse, status_code=201)
def create_incident(payload: IncidentCreate, db: Session = Depends(get_db)):
    inc = Incident(**payload.model_dump())
    db.add(inc)
    db.commit()
    db.refresh(inc)
    return inc


@router.patch("/{incident_id}", response_model=IncidentResponse)
def update_incident(
    incident_id: int,
    payload: IncidentUpdate,
    db: Session = Depends(get_db),
):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    update_data = payload.model_dump(exclude_unset=True)
    if "status" in update_data and update_data["status"] == "RESOLVED":
        update_data["resolved_at"] = datetime.utcnow()
    for k, v in update_data.items():
        setattr(inc, k, v)
    db.commit()
    db.refresh(inc)
    return inc
