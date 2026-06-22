"""
Reports API — generate and download PDF reports.
"""
import os
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Report, Incident, SensorData
from app.schemas.schemas import ReportResponse
from app.services.report_generator import generate_report as gen_pdf
from app.api.statistics import get_statistics

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("", response_model=list[ReportResponse])
def list_reports(db: Session = Depends(get_db)):
    return db.query(Report).order_by(Report.created_at.desc()).limit(20).all()


@router.post("/generate/{report_type}", response_model=ReportResponse)
def generate_report(
    report_type: str,
    db: Session = Depends(get_db),
):
    report_type = report_type.upper()
    if report_type not in ["DAILY", "WEEKLY", "INCIDENT", "RISK"]:
        raise HTTPException(status_code=400, detail="Invalid report type")

    stats = get_statistics(db)
    incidents = db.query(Incident).order_by(Incident.timestamp.desc()).limit(50).all()
    sensor_data = db.query(SensorData).order_by(SensorData.timestamp.desc()).limit(100).all()

    inc_dicts = [
        {
            "id": i.id,
            "title": i.title,
            "severity": i.severity,
            "status": i.status,
            "zone": i.zone,
            "timestamp": i.timestamp,
        }
        for i in incidents
    ]
    sensor_dicts = [
        {
            "timestamp": s.timestamp,
            "zone": s.zone,
            "risk_score": s.risk_score,
            "risk_level": s.risk_level,
        }
        for s in sensor_data
    ]

    file_path = gen_pdf(report_type, stats.model_dump(), inc_dicts, sensor_dicts)

    type_labels = {
        "DAILY": "Daily Safety Report",
        "WEEKLY": "Weekly Safety Report",
        "INCIDENT": "Incident Analysis Report",
        "RISK": "Risk Assessment Report",
    }
    report = Report(
        report_type=report_type,
        title=type_labels[report_type],
        file_path=file_path,
        summary=f"Auto-generated {report_type.lower()} report. Total incidents: {stats.total_incidents}",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("/download/{report_id}")
def download_report(report_id: int, db: Session = Depends(get_db)):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if not report.file_path or not os.path.exists(report.file_path):
        raise HTTPException(status_code=404, detail="Report file not found on disk")
    return FileResponse(
        path=report.file_path,
        media_type="application/pdf",
        filename=os.path.basename(report.file_path),
    )
