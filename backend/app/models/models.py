from sqlalchemy import Column, Integer, Float, String, DateTime, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database.database import Base


class SensorData(Base):
    __tablename__ = "sensor_data"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    temperature = Column(Float, nullable=False)
    gas_level = Column(Float, nullable=False)
    pressure = Column(Float, nullable=False)
    humidity = Column(Float, nullable=False)
    machine_health = Column(Float, nullable=False)  # 0-100
    worker_count = Column(Integer, nullable=False)
    permit_status = Column(String(20), nullable=False)  # ACTIVE, EXPIRED, PENDING
    risk_score = Column(Float, default=0.0)
    risk_level = Column(String(10), default="LOW")  # LOW, MEDIUM, HIGH, CRITICAL
    zone = Column(String(50), default="Zone A")


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    severity = Column(String(10), nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    status = Column(String(20), default="OPEN")  # OPEN, INVESTIGATING, RESOLVED
    zone = Column(String(50), nullable=True)
    worker_id = Column(Integer, ForeignKey("workers.id"), nullable=True)
    machine_id = Column(Integer, ForeignKey("machines.id"), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    root_cause = Column(Text, nullable=True)
    actions_taken = Column(Text, nullable=True)
    ai_recommendation = Column(Text, nullable=True)

    worker = relationship("Worker", back_populates="incidents")
    machine = relationship("Machine", back_populates="incidents")


class Worker(Base):
    __tablename__ = "workers"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    employee_id = Column(String(50), unique=True, nullable=False)
    department = Column(String(100), nullable=True)
    role = Column(String(100), nullable=True)
    zone = Column(String(50), nullable=True)
    status = Column(String(20), default="ACTIVE")  # ACTIVE, ON_LEAVE, OFF_SHIFT
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    last_training = Column(DateTime(timezone=True), nullable=True)
    safety_score = Column(Float, default=100.0)

    incidents = relationship("Incident", back_populates="worker")
    permits = relationship("Permit", back_populates="worker")


class Machine(Base):
    __tablename__ = "machines"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    machine_id = Column(String(50), unique=True, nullable=False)
    machine_type = Column(String(100), nullable=True)
    zone = Column(String(50), nullable=True)
    status = Column(String(20), default="OPERATIONAL")  # OPERATIONAL, MAINTENANCE, FAULT, OFFLINE
    health_score = Column(Float, default=100.0)
    last_maintenance = Column(DateTime(timezone=True), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)

    incidents = relationship("Incident", back_populates="machine")


class Permit(Base):
    __tablename__ = "permits"

    id = Column(Integer, primary_key=True, index=True)
    permit_number = Column(String(50), unique=True, nullable=False)
    permit_type = Column(String(100), nullable=False)  # HOT_WORK, CONFINED_SPACE, ELECTRICAL, etc.
    issued_at = Column(DateTime(timezone=True), server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False)
    status = Column(String(20), default="ACTIVE")  # ACTIVE, EXPIRED, SUSPENDED, COMPLETED
    zone = Column(String(50), nullable=True)
    worker_id = Column(Integer, ForeignKey("workers.id"), nullable=True)
    description = Column(Text, nullable=True)
    risk_level = Column(String(10), default="LOW")

    worker = relationship("Worker", back_populates="permits")


class ChatHistory(Base):
    __tablename__ = "chat_history"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    session_id = Column(String(100), nullable=False, index=True)
    role = Column(String(10), nullable=False)  # user, assistant
    content = Column(Text, nullable=False)
    citations = Column(Text, nullable=True)  # JSON string


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    report_type = Column(String(50), nullable=False)  # DAILY, WEEKLY, INCIDENT, RISK
    title = Column(String(200), nullable=False)
    file_path = Column(String(500), nullable=True)
    summary = Column(Text, nullable=True)
