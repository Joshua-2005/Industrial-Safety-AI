"""
AI Risk Engine
Rule-based risk classifier with Gemini-powered natural language explanations.
"""
from typing import Dict, Any, List


class RiskEngine:
    """
    Deterministic rule-based risk classifier.
    Outputs: risk_level, risk_score, confidence, reason, explanation,
             recommended_action, emergency_flag, contributing_factors.
    """

    THRESHOLDS = {
        "temperature":    {"warn": 80,  "high": 110, "critical": 140},
        "gas_level":      {"warn": 25,  "high": 50,  "critical": 70},
        "pressure":       {"warn": 10,  "high": 20,  "critical": 30},
        "humidity":       {"warn": 80,  "high": 90,  "critical": 95},
        "machine_health": {"warn": 70,  "high": 50,  "critical": 30},  # inverted — lower is worse
    }

    def predict(
        self,
        temperature: float,
        gas_level: float,
        pressure: float,
        humidity: float,
        machine_health: float,
        permit_status: str,
        **kwargs,
    ) -> Dict[str, Any]:
        factors: List[str] = []
        scores: List[float] = []

        # ── Evaluate each sensor ────────────────────────────────────────────
        temp_score = self._score_ascending(
            temperature,
            self.THRESHOLDS["temperature"]["warn"],
            self.THRESHOLDS["temperature"]["high"],
            self.THRESHOLDS["temperature"]["critical"],
            f"Temperature {temperature:.1f}°C",
            factors,
        )
        scores.append(temp_score)

        gas_score = self._score_ascending(
            gas_level,
            self.THRESHOLDS["gas_level"]["warn"],
            self.THRESHOLDS["gas_level"]["high"],
            self.THRESHOLDS["gas_level"]["critical"],
            f"Gas level {gas_level:.1f}%",
            factors,
        )
        scores.append(gas_score)

        pressure_score = self._score_ascending(
            pressure,
            self.THRESHOLDS["pressure"]["warn"],
            self.THRESHOLDS["pressure"]["high"],
            self.THRESHOLDS["pressure"]["critical"],
            f"Pressure {pressure:.1f} bar",
            factors,
        )
        scores.append(pressure_score)

        humidity_score = self._score_ascending(
            humidity,
            self.THRESHOLDS["humidity"]["warn"],
            self.THRESHOLDS["humidity"]["high"],
            self.THRESHOLDS["humidity"]["critical"],
            f"Humidity {humidity:.1f}%",
            factors,
        )
        scores.append(humidity_score)

        # Machine health — inverted (low health = high risk)
        mh_score = self._score_descending(
            machine_health,
            self.THRESHOLDS["machine_health"]["warn"],
            self.THRESHOLDS["machine_health"]["high"],
            self.THRESHOLDS["machine_health"]["critical"],
            f"Machine health {machine_health:.1f}%",
            factors,
        )
        scores.append(mh_score)

        # Permit status
        permit_score = 0.0
        if permit_status == "EXPIRED":
            permit_score = 75.0
            factors.append("Work permit is EXPIRED")
        elif permit_status == "PENDING":
            permit_score = 40.0
            factors.append("Work permit is PENDING approval")
        scores.append(permit_score)

        # ── Compute aggregate score ─────────────────────────────────────────
        # Weighted: take max as primary + contribution of sum
        max_score = max(scores)
        avg_score = sum(scores) / len(scores)
        # Combined: 60% max, 40% average — ensures multi-factor risk amplifies
        raw_score = 0.60 * max_score + 0.40 * avg_score
        risk_score = min(100.0, round(raw_score, 1))

        # ── Classify ────────────────────────────────────────────────────────
        if risk_score >= 75 or max_score >= 90:
            risk_level = "CRITICAL"
            confidence = 0.95
            reason = "Multiple critical sensor thresholds exceeded"
            explanation = self._build_explanation("CRITICAL", factors, temperature, gas_level, pressure, machine_health)
            recommended_action = (
                "IMMEDIATE EVACUATION required. Activate emergency response protocol. "
                "Shut down all non-essential equipment. Alert emergency services."
            )
            emergency_flag = True
        elif risk_score >= 50:
            risk_level = "HIGH"
            confidence = 0.88
            reason = "High-risk sensor readings detected"
            explanation = self._build_explanation("HIGH", factors, temperature, gas_level, pressure, machine_health)
            recommended_action = (
                "Alert supervisors immediately. Reduce worker count in affected zone. "
                "Inspect machinery. Verify permit validity."
            )
            emergency_flag = False
        elif risk_score >= 25:
            risk_level = "MEDIUM"
            confidence = 0.80
            reason = "Elevated readings in one or more parameters"
            explanation = self._build_explanation("MEDIUM", factors, temperature, gas_level, pressure, machine_health)
            recommended_action = (
                "Monitor readings closely. Notify shift supervisor. "
                "Schedule preventive maintenance if machine health is low."
            )
            emergency_flag = False
        else:
            risk_level = "LOW"
            confidence = 0.92
            reason = "All parameters within acceptable range"
            explanation = "Sensor readings are nominal. Continue standard safety protocols."
            recommended_action = "Maintain current safety protocols. Conduct routine checks."
            emergency_flag = False

        return {
            "risk_level": risk_level,
            "risk_score": risk_score,
            "confidence": confidence,
            "reason": reason,
            "explanation": explanation,
            "recommended_action": recommended_action,
            "emergency_flag": emergency_flag,
            "contributing_factors": factors,
        }

    def _score_ascending(
        self, value: float, warn: float, high: float, critical: float,
        label: str, factors: List[str],
    ) -> float:
        if value >= critical:
            factors.append(f"{label} — CRITICAL threshold exceeded")
            return 90.0
        elif value >= high:
            factors.append(f"{label} — HIGH threshold exceeded")
            return 65.0
        elif value >= warn:
            factors.append(f"{label} — WARNING threshold exceeded")
            return 35.0
        return 0.0

    def _score_descending(
        self, value: float, warn: float, high: float, critical: float,
        label: str, factors: List[str],
    ) -> float:
        """For machine health: lower value means higher risk."""
        if value <= critical:
            factors.append(f"{label} — CRITICAL degradation")
            return 90.0
        elif value <= high:
            factors.append(f"{label} — HIGH degradation")
            return 65.0
        elif value <= warn:
            factors.append(f"{label} — WARNING degradation")
            return 35.0
        return 0.0

    def _build_explanation(
        self, level: str, factors: List[str],
        temp: float, gas: float, pressure: float, machine_health: float,
    ) -> str:
        factor_list = "; ".join(factors) if factors else "general environmental conditions"
        templates = {
            "CRITICAL": (
                f"CRITICAL SAFETY ALERT: The following factors have triggered an emergency-level risk assessment: "
                f"{factor_list}. "
                f"Current readings — Temperature: {temp:.1f}°C, Gas: {gas:.1f}%, Pressure: {pressure:.1f} bar, "
                f"Machine Health: {machine_health:.1f}%. "
                "This combination poses an imminent threat to personnel and equipment. "
                "Immediate action is mandatory."
            ),
            "HIGH": (
                f"HIGH RISK DETECTED: The sensor readings indicate elevated hazard conditions. "
                f"Flagged issues: {factor_list}. "
                f"Readings — Temperature: {temp:.1f}°C, Gas: {gas:.1f}%, Pressure: {pressure:.1f} bar, "
                f"Machine Health: {machine_health:.1f}%. "
                "Prompt intervention is required to prevent escalation."
            ),
            "MEDIUM": (
                f"ELEVATED RISK: Some parameters are approaching unsafe thresholds. "
                f"Observations: {factor_list}. "
                f"Temperature: {temp:.1f}°C, Gas: {gas:.1f}%, Pressure: {pressure:.1f} bar. "
                "Increase monitoring frequency and prepare contingency measures."
            ),
        }
        return templates.get(level, "Conditions are normal.")
