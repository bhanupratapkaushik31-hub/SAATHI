import abc
import math
from typing import Dict, Any, List

class DistressPredictionModel(abc.ABC):
    """
    Abstract interface for Distress Escalation Prediction Models.
    Statutory Notice: These models produce prototype early-warning decision-support signals
    for authorized caseworkers. They do NOT perform psychiatric or clinical diagnosis.
    """
    @abc.abstractmethod
    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        pass

    @abc.abstractmethod
    def get_model_info(self) -> Dict[str, Any]:
        pass


class RuleBasedEscalationModel(DistressPredictionModel):
    """
    Deterministic rule-based early escalation model.
    Evaluates rate of change, persistence, and dimensional spikes.
    """
    def __init__(self):
        self.version = "RULE_ESCALATION_V1.0"

    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        svi_delta = features.get("svi_delta", 0.0)
        velocity = features.get("velocity", "LOW")
        persistent_high = features.get("persistent_high_distress", False)
        dimension_spikes = features.get("dimension_spikes", [])
        missed_checkins = features.get("missed_checkins", 0)
        safety_override = features.get("safety_override", False)
        current_svi = features.get("current_svi", 35.0)

        # Baseline score from current SVI
        base = current_svi * 0.35

        # Delta & Velocity Contribution
        delta_score = max(0.0, svi_delta * 1.8)
        if velocity == "RAPID":
            delta_score += 25.0
        elif velocity == "HIGH":
            delta_score += 15.0
        elif velocity == "MODERATE":
            delta_score += 8.0

        # Persistence Contribution
        persistence_score = 22.0 if persistent_high else 0.0

        # Dimension Spikes Contribution
        spike_score = min(25.0, len(dimension_spikes) * 12.0)

        # Missed Checkins
        missed_score = min(15.0, missed_checkins * 5.0)

        raw_ews = base + delta_score + persistence_score + spike_score + missed_score
        ews_score = max(5.0, min(100.0, raw_ews))

        # Enforce Hard Safety Override
        if safety_override:
            ews_score = max(ews_score, 88.0)
            category = "URGENT"
        elif ews_score >= 80.0:
            category = "URGENT"
        elif ews_score >= 60.0:
            category = "ELEVATED"
        elif ews_score >= 40.0:
            category = "WATCH"
        else:
            category = "GREEN"

        drivers: List[str] = []
        if safety_override:
            drivers.append("Critical safety signal active; immediate protection hold required.")
        if velocity in ["RAPID", "HIGH"]:
            drivers.append(f"Accelerated risk velocity ({velocity}) across recent sessions.")
        if svi_delta >= 10.0:
            drivers.append(f"Sustained upward SVI change (+{svi_delta:.1f} points).")
        if persistent_high:
            drivers.append("Chronic high distress maintained over consecutive monitoring check-ins.")
        if dimension_spikes:
            spikes_str = ", ".join(dimension_spikes)
            drivers.append(f"Acute dimensional surge detected in: {spikes_str}.")
        if missed_checkins >= 1:
            drivers.append(f"Unscheduled check-in gap ({missed_checkins} missed follow-up).")

        if not drivers:
            drivers.append("Distress indicators stable within expected monitoring baseline.")

        return {
            "early_warning_score": round(ews_score, 1),
            "category": category,
            "trend": "ESCALATING" if ews_score >= 80 else ("WORSENING" if ews_score >= 60 else "STABLE"),
            "confidence": 0.86,
            "drivers": drivers,
            "human_review_required": category in ["ELEVATED", "URGENT"] or safety_override,
            "model_name": "RuleBasedEscalationModel"
        }

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "model_name": "RuleBasedEscalationModel",
            "version": self.version,
            "is_statistically_validated": False,
            "validation_notice": "Validation dataset not available. Calibrated on synthetic benchmarks."
        }


class LogisticRegressionModel(DistressPredictionModel):
    """
    Interpretable logistic regression model calibrated on synthetic SIH benchmark features.
    Computes log-odds of near-term distress escalation:
    logit(p) = w0 + w1*svi + w2*delta + w3*persistence + w4*spikes + w5*missed
    """
    def __init__(self):
        self.version = "LOGISTIC_ESCALATION_SYNTHETIC_V1.0"
        # Calibrated weights on synthetic trajectories
        self.intercept = -2.8
        self.w_current_svi = 0.035
        self.w_svi_delta = 0.085
        self.w_persistent = 0.95
        self.w_dimension_spikes = 0.75
        self.w_missed = 0.40

    def predict(self, features: Dict[str, Any]) -> Dict[str, Any]:
        current_svi = features.get("current_svi", 35.0)
        svi_delta = features.get("svi_delta", 0.0)
        persistent = 1.0 if features.get("persistent_high_distress", False) else 0.0
        spikes_count = float(len(features.get("dimension_spikes", [])))
        missed = float(features.get("missed_checkins", 0))
        safety_override = features.get("safety_override", False)

        logit = (
            self.intercept
            + (self.w_current_svi * current_svi)
            + (self.w_svi_delta * svi_delta)
            + (self.w_persistent * persistent)
            + (self.w_dimension_spikes * spikes_count)
            + (self.w_missed * missed)
        )

        probability = 1.0 / (1.0 + math.exp(-logit))
        ews_score = probability * 100.0

        if safety_override:
            ews_score = max(ews_score, 88.0)
            category = "URGENT"
        elif ews_score >= 80.0:
            category = "URGENT"
        elif ews_score >= 60.0:
            category = "ELEVATED"
        elif ews_score >= 40.0:
            category = "WATCH"
        else:
            category = "GREEN"

        drivers = []
        if safety_override:
            drivers.append("Safety priority hold active (immediate danger or self-harm override).")
        if probability >= 0.70:
            drivers.append(f"Statistical escalation probability: {probability * 100:.1f}%.")
        if svi_delta > 8.0:
            drivers.append(f"Trajectory upward drift: +{svi_delta:.1f} points.")
        if persistent:
            drivers.append("Continuous high-distress trajectory across historical check-ins.")

        return {
            "early_warning_score": round(ews_score, 1),
            "category": category,
            "trend": "ESCALATING" if ews_score >= 80 else ("WORSENING" if ews_score >= 60 else "STABLE"),
            "confidence": 0.84,
            "drivers": drivers or ["Statistical risk profile stable within expected variance."],
            "human_review_required": category in ["ELEVATED", "URGENT"] or safety_override,
            "model_name": "LogisticRegressionModel"
        }

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "model_name": "LogisticRegressionModel",
            "version": self.version,
            "is_statistically_validated": False,
            "validation_notice": "Validation dataset not available. Coefficients calibrated on synthetic SIH fixtures."
        }
