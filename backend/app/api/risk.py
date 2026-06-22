"""
Risk Prediction API.
"""
from fastapi import APIRouter
from app.schemas.schemas import RiskPredictionRequest, RiskPredictionResponse
from app.services.risk_engine import RiskEngine

router = APIRouter(prefix="/predict-risk", tags=["Risk"])
_engine = RiskEngine()


@router.post("", response_model=RiskPredictionResponse)
def predict_risk(payload: RiskPredictionRequest):
    """Run the AI Risk Engine on provided sensor values."""
    result = _engine.predict(
        temperature=payload.temperature,
        gas_level=payload.gas_level,
        pressure=payload.pressure,
        humidity=payload.humidity,
        machine_health=payload.machine_health,
        permit_status=payload.permit_status,
    )
    return RiskPredictionResponse(**result)
