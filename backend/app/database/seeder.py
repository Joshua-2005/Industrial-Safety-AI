"""
Database seeder — populates initial workers, machines, permits, and incidents.
"""
import random
from datetime import datetime, timedelta

from sqlalchemy.orm import Session
from app.models.models import Worker, Machine, Permit, Incident


WORKER_NAMES = [
    "James Rodriguez", "Sarah Chen", "Michael Patel", "Emily Johnson",
    "David Kim", "Lisa Williams", "Robert Martinez", "Amanda Brown",
    "Christopher Lee", "Jessica Davis", "Daniel Wilson", "Michelle Taylor",
    "Joshua Anderson", "Stephanie Thomas", "Andrew Jackson",
]

DEPARTMENTS = ["Chemical Processing", "Welding", "Compressor Operations", "Storage & Logistics", "Maintenance"]
ROLES = ["Senior Operator", "Safety Officer", "Machine Technician", "Shift Supervisor", "Quality Inspector"]
ZONES = ["Zone A - Chemical Plant", "Zone B - Welding Bay", "Zone C - Compressor Room", "Zone D - Storage Area"]

MACHINE_NAMES = [
    ("Distillation Column", "DC"),
    ("Heat Exchanger Unit", "HEX"),
    ("Compressor Array", "CA"),
    ("Reaction Vessel", "RV"),
    ("Cooling Tower", "CT"),
    ("High-Pressure Pump", "HPP"),
    ("Gas Separator", "GS"),
    ("Industrial Boiler", "IB"),
]

PERMIT_TYPES = ["HOT_WORK", "CONFINED_SPACE", "ELECTRICAL", "CHEMICAL_HANDLING", "WORKING_AT_HEIGHT"]

INCIDENT_TITLES = [
    "Gas leak detected near distillation column",
    "Pressure valve malfunction in Zone C",
    "Worker PPE non-compliance reported",
    "Temperature spike in chemical reactor",
    "Electrical fault in control panel",
    "Spill of corrosive material in Zone D",
    "Machinery guard removed without permit",
    "Confined space entry without authorization",
    "Fire alarm triggered — false alarm",
    "Near-miss: forklift and pedestrian",
]


def seed_database(db: Session):
    """Seed initial data if tables are empty."""
    if db.query(Worker).count() > 0:
        return  # Already seeded

    # ── Workers ──────────────────────────────────────────────────────────────
    workers = []
    # Approximate factory coords (industrial area)
    base_lat, base_lon = 28.6139, 77.2090  # Delhi industrial
    for i, name in enumerate(WORKER_NAMES):
        w = Worker(
            name=name,
            employee_id=f"EMP-{1000 + i}",
            department=random.choice(DEPARTMENTS),
            role=random.choice(ROLES),
            zone=random.choice(ZONES),
            status="ACTIVE",
            latitude=base_lat + random.uniform(-0.01, 0.01),
            longitude=base_lon + random.uniform(-0.01, 0.01),
            safety_score=round(random.uniform(75, 100), 1),
            last_training=datetime.utcnow() - timedelta(days=random.randint(10, 180)),
        )
        db.add(w)
        workers.append(w)
    db.flush()

    # ── Machines ─────────────────────────────────────────────────────────────
    machines = []
    statuses = ["OPERATIONAL", "OPERATIONAL", "OPERATIONAL", "MAINTENANCE", "FAULT"]
    for i, (mname, prefix) in enumerate(MACHINE_NAMES):
        m = Machine(
            name=mname,
            machine_id=f"{prefix}-{100 + i}",
            machine_type=mname.split()[0],
            zone=ZONES[i % len(ZONES)],
            status=random.choice(statuses),
            health_score=round(random.uniform(55, 100), 1),
            last_maintenance=datetime.utcnow() - timedelta(days=random.randint(5, 90)),
            latitude=base_lat + random.uniform(-0.01, 0.01),
            longitude=base_lon + random.uniform(-0.01, 0.01),
        )
        db.add(m)
        machines.append(m)
    db.flush()

    # ── Permits ──────────────────────────────────────────────────────────────
    for i in range(12):
        now = datetime.utcnow()
        issued = now - timedelta(days=random.randint(0, 10))
        expires = issued + timedelta(days=random.randint(1, 14))
        status = "ACTIVE" if expires > now else "EXPIRED"
        p = Permit(
            permit_number=f"PERM-{2024000 + i}",
            permit_type=random.choice(PERMIT_TYPES),
            issued_at=issued,
            expires_at=expires,
            status=status,
            zone=random.choice(ZONES),
            worker_id=random.choice(workers).id,
            risk_level=random.choice(["LOW", "MEDIUM", "HIGH"]),
        )
        db.add(p)

    # ── Incidents ────────────────────────────────────────────────────────────
    severities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    inc_statuses = ["OPEN", "INVESTIGATING", "RESOLVED"]
    for i, title in enumerate(INCIDENT_TITLES):
        created = datetime.utcnow() - timedelta(days=random.randint(0, 30))
        severity = random.choice(severities)
        status = random.choice(inc_statuses)
        inc = Incident(
            title=title,
            description=f"Automated incident report: {title}. Investigation ongoing.",
            severity=severity,
            status=status,
            zone=random.choice(ZONES),
            worker_id=random.choice(workers).id if random.random() > 0.3 else None,
            machine_id=random.choice(machines).id if random.random() > 0.5 else None,
            root_cause="Under investigation" if status != "RESOLVED" else "Equipment failure due to deferred maintenance",
            actions_taken="Immediate area secured" if status == "RESOLVED" else None,
            ai_recommendation="Schedule preventive maintenance and conduct toolbox talk.",
        )
        inc.timestamp = created
        if status == "RESOLVED":
            inc.resolved_at = created + timedelta(hours=random.randint(1, 48))
        db.add(inc)

    db.commit()
    print("[OK] Database seeded successfully.")
