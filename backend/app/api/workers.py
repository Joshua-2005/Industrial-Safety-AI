"""
Workers and Machines API.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.models import Worker, Machine
from app.schemas.schemas import WorkerResponse, WorkerList, MachineResponse

router = APIRouter(tags=["Workers & Machines"])


@router.get("/workers", response_model=WorkerList)
def list_workers(db: Session = Depends(get_db)):
    rows = db.query(Worker).filter(Worker.status == "ACTIVE").all()
    return WorkerList(data=rows, total=len(rows))


@router.get("/machines")
def list_machines(db: Session = Depends(get_db)):
    rows = db.query(Machine).all()
    return {"data": [MachineResponse.model_validate(m) for m in rows], "total": len(rows)}
