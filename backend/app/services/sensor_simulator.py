"""
Sensor Simulator Service
Generates realistic industrial IoT sensor readings and persists them to SQLite.
"""
import random
import math
from datetime import datetime
from typing import Dict, Any

from sqlalchemy.orm import Session

from app.models.models import SensorData
from app.services.risk_engine import RiskEngine

_risk_engine = RiskEngine()

# Zone definitions with baseline profiles
ZONES = {
    "Zone A - Chemical Plant": {
        "temp_base": 75, "gas_base": 20, "pressure_base": 8, "humidity_base": 60,
    },
    "Zone B - Welding Bay": {
        "temp_base": 95, "gas_base": 35, "pressure_base": 6, "humidity_base": 45,
    },
    "Zone C - Compressor Room": {
        "temp_base": 55, "gas_base": 10, "pressure_base": 15, "humidity_base": 40,
    },
    "Zone D - Storage Area": {
        "temp_base": 40, "gas_base": 5, "pressure_base": 3, "humidity_base": 70,
    },
}

_drift_state: Dict[str, float] = {}  # Drift accumulators per zone


def _drift(key: str, magnitude: float = 0.3) -> float:
    """Random-walk drift component for realism."""
    current = _drift_state.get(key, 0.0)
    current += random.uniform(-magnitude, magnitude)
    current = max(-5, min(5, current))  # Clamp drift
    _drift_state[key] = current
    return current


def generate_sensor_reading(zone: str) -> Dict[str, Any]:
    """Generate one realistic sensor reading for a zone."""
    profile = ZONES.get(zone, list(ZONES.values())[0])
    t = datetime.utcnow()

    # Time-of-day factor: higher activity during work hours
    hour = t.hour
    day_factor = 1.0 if 7 <= hour <= 18 else 0.7

    # Introduce occasional anomaly spikes (~5% chance)
    spike = random.random() < 0.05

    temp_base = profile["temp_base"] * day_factor + _drift(f"{zone}_temp", 1.0)
    gas_base = profile["gas_base"] * day_factor + _drift(f"{zone}_gas", 1.5)
    pressure_base = profile["pressure_base"] + _drift(f"{zone}_pressure", 0.5)
    humidity_base = profile["humidity_base"] + _drift(f"{zone}_humidity", 0.8)

    temperature = round(temp_base + random.gauss(0, 2) + (random.uniform(15, 30) if spike else 0), 2)
    gas_level = round(max(0, gas_base + random.gauss(0, 2) + (random.uniform(30, 50) if spike else 0)), 2)
    pressure = round(max(0, pressure_base + random.gauss(0, 0.5) + (random.uniform(5, 10) if spike else 0)), 2)
    humidity = round(min(100, max(0, humidity_base + random.gauss(0, 3))), 2)
    machine_health = round(max(0, min(100, 85 + _drift(f"{zone}_mh", 2) + random.gauss(0, 3) - (20 if spike else 0))), 2)
    worker_count = max(0, int(random.gauss(15 if day_factor > 0.8 else 5, 3)))
    permit_status = random.choices(
        ["ACTIVE", "EXPIRED", "PENDING"],
        weights=[0.75, 0.10, 0.15],
    )[0]

    # Clamp sensor values to realistic ranges
    temperature = max(-10, min(180, temperature))
    gas_level = max(0, min(100, gas_level))
    pressure = max(0, min(150, pressure))

    return {
        "temperature": temperature,
        "gas_level": gas_level,
        "pressure": pressure,
        "humidity": humidity,
        "machine_health": machine_health,
        "worker_count": worker_count,
        "permit_status": permit_status,
        "zone": zone,
    }


def simulate_and_store(db: Session) -> Dict[str, Any]:
    """Generate readings for all zones, run risk engine, persist, return latest."""
    latest = None
    for zone in ZONES:
        reading = generate_sensor_reading(zone)
        risk = _risk_engine.predict(
            temperature=reading["temperature"],
            gas_level=reading["gas_level"],
            pressure=reading["pressure"],
            humidity=reading["humidity"],
            machine_health=reading["machine_health"],
            permit_status=reading["permit_status"],
        )
        sensor = SensorData(
            **reading,
            risk_score=risk["risk_score"],
            risk_level=risk["risk_level"],
        )
        db.add(sensor)
        if zone == "Zone A - Chemical Plant":
            latest = {**reading, **risk}
    db.commit()
    return latest or {}
