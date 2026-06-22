from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class RiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class PermitStatus(str, Enum):
    ACTIVE = "ACTIVE"
    EXPIRED = "EXPIRED"
    PENDING = "PENDING"
    SUSPENDED = "SUSPENDED"
    COMPLETED = "COMPLETED"


class IncidentStatus(str, Enum):
    OPEN = "OPEN"
    INVESTIGATING = "INVESTIGATING"
    RESOLVED = "RESOLVED"


# ── Sensor Schemas ──────────────────────────────────────────────────────────

class SensorDataBase(BaseModel):
    temperature: float = Field(..., ge=-50, le=200, description="Celsius")
    gas_level: float = Field(..., ge=0, le=100, description="PPM percentage")
    pressure: float = Field(..., ge=0, le=200, description="Bar")
    humidity: float = Field(..., ge=0, le=100, description="Percent")
    machine_health: float = Field(..., ge=0, le=100, description="Health score 0-100")
    worker_count: int = Field(..., ge=0)
    permit_status: str = Field(..., description="ACTIVE | EXPIRED | PENDING")
    zone: Optional[str] = "Zone A"


class SensorDataCreate(SensorDataBase):
    pass


class SensorDataResponse(SensorDataBase):
    id: int
    timestamp: datetime
    risk_score: float
    risk_level: str

    model_config = {"from_attributes": True}


class SensorDataList(BaseModel):
    data: List[SensorDataResponse]
    total: int


# ── Risk Prediction Schemas ─────────────────────────────────────────────────

class RiskPredictionRequest(BaseModel):
    temperature: float
    gas_level: float
    pressure: float
    humidity: float
    machine_health: float
    permit_status: str
    worker_count: int = 0
    zone: Optional[str] = "Zone A"


class RiskPredictionResponse(BaseModel):
    risk_level: RiskLevel
    risk_score: float = Field(..., ge=0, le=100)
    confidence: float = Field(..., ge=0, le=1)
    reason: str
    explanation: str
    recommended_action: str
    emergency_flag: bool
    contributing_factors: List[str]


# ── Incident Schemas ────────────────────────────────────────────────────────

class IncidentBase(BaseModel):
    title: str
    description: Optional[str] = None
    severity: RiskLevel
    zone: Optional[str] = None
    worker_id: Optional[int] = None
    machine_id: Optional[int] = None


class IncidentCreate(IncidentBase):
    pass


class IncidentUpdate(BaseModel):
    status: Optional[IncidentStatus] = None
    root_cause: Optional[str] = None
    actions_taken: Optional[str] = None
    ai_recommendation: Optional[str] = None


class IncidentResponse(IncidentBase):
    id: int
    timestamp: datetime
    status: str
    resolved_at: Optional[datetime] = None
    root_cause: Optional[str] = None
    actions_taken: Optional[str] = None
    ai_recommendation: Optional[str] = None

    model_config = {"from_attributes": True}


class IncidentList(BaseModel):
    data: List[IncidentResponse]
    total: int


# ── Worker Schemas ──────────────────────────────────────────────────────────

class WorkerResponse(BaseModel):
    id: int
    name: str
    employee_id: str
    department: Optional[str] = None
    role: Optional[str] = None
    zone: Optional[str] = None
    status: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    safety_score: float

    model_config = {"from_attributes": True}


class WorkerList(BaseModel):
    data: List[WorkerResponse]
    total: int


# ── Machine Schemas ─────────────────────────────────────────────────────────

class MachineResponse(BaseModel):
    id: int
    name: str
    machine_id: str
    machine_type: Optional[str] = None
    zone: Optional[str] = None
    status: str
    health_score: float
    latitude: Optional[float] = None
    longitude: Optional[float] = None

    model_config = {"from_attributes": True}


# ── Statistics Schemas ──────────────────────────────────────────────────────

class StatisticsResponse(BaseModel):
    total_incidents: int
    open_incidents: int
    resolved_incidents: int
    critical_incidents: int
    avg_risk_score: float
    active_permits: int
    total_workers: int
    machines_operational: int
    machines_fault: int
    safety_score: float


# ── Chat Schemas ────────────────────────────────────────────────────────────

class ChatMessageRequest(BaseModel):
    message: str
    session_id: str = "default"


class ChatMessageResponse(BaseModel):
    response: str
    citations: List[str] = []
    session_id: str


# ── Report Schemas ──────────────────────────────────────────────────────────

class ReportResponse(BaseModel):
    id: int
    created_at: datetime
    report_type: str
    title: str
    file_path: Optional[str] = None
    summary: Optional[str] = None

    model_config = {"from_attributes": True}
