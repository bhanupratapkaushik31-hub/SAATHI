import datetime
from typing import List, Dict, Any, Tuple, Optional
from app.core.config import settings
from app.services.predictive_models import RuleBasedEscalationModel, LogisticRegressionModel
from app.schemas.schemas import WhatNeedsAttentionItem, WhatChangedOut, EarlyWarningOut

class EscalationEngine:
    def __init__(self):
        self.rule_model = RuleBasedEscalationModel()
        self.logistic_model = LogisticRegressionModel()

    def calculate_velocity(self, score_delta: float, days: float) -> Tuple[str, float]:
        """
        Calculates rate of risk change (velocity).
        40 -> 45 over 30 days is LOW; 40 -> 45 in 24 hours is HIGH/RAPID.
        """
        safe_days = max(0.1, days)
        points_per_day = round(score_delta / safe_days, 2)

        if score_delta >= settings.RAPID_ESCALATION_DELTA_THRESHOLD and safe_days <= (settings.RAPID_ESCALATION_WINDOW_HOURS / 24.0):
            return "RAPID", points_per_day
        elif points_per_day >= 3.5 or (score_delta >= 10.0 and safe_days <= 4.0):
            return "RAPID", points_per_day
        elif points_per_day >= 1.8 or score_delta >= 8.0:
            return "HIGH", points_per_day
        elif points_per_day >= 0.6 or score_delta >= 4.0:
            return "MODERATE", points_per_day
        else:
            return "LOW", points_per_day

    def detect_persistent_distress(
        self, historical_scores: List[float], cutoff: float = 60.0, min_sessions: int = 3
    ) -> bool:
        """
        Identifies sustained high distress (e.g. 68, 70, 67, 72) over consecutive check-ins.
        """
        if len(historical_scores) < min_sessions:
            return False
        recent = historical_scores[-min_sessions:]
        return all(s >= cutoff for s in recent)

    def detect_dimension_spikes(
        self, current_dims: Dict[str, float], previous_dims: Dict[str, float], threshold: float = 20.0
    ) -> List[Tuple[str, float]]:
        """
        Identifies when an individual dimension surges significantly between sessions,
        even if overall SVI change was dampened by averaging.
        """
        spikes = []
        for dim, cur_score in current_dims.items():
            prev_score = previous_dims.get(dim, cur_score)
            delta = cur_score - prev_score
            if delta >= threshold:
                spikes.append((dim, delta))
        return spikes

    def determine_operational_priority(
        self,
        svi_score: float,
        ews_score: float,
        safety_override: bool = False,
        is_overdue: bool = False
    ) -> str:
        """
        Unified operational priority for administrative triage:
        P1 — CRITICAL, P2 — URGENT, P3 — PRIORITY, P4 — ROUTINE.
        Non-diagnostic operational categorization.
        """
        if safety_override or svi_score >= settings.SVI_THRESHOLD_CRITICAL:
            return "P1_CRITICAL"
        if ews_score >= settings.EWS_THRESHOLD_URGENT or (svi_score >= 60.0 and ews_score >= 60.0):
            return "P1_CRITICAL"
        if ews_score >= settings.EWS_THRESHOLD_ELEVATED or svi_score >= settings.SVI_THRESHOLD_HIGH or is_overdue:
            return "P2_URGENT"
        if ews_score >= settings.EWS_THRESHOLD_WATCH or svi_score >= settings.SVI_THRESHOLD_MODERATE:
            return "P3_PRIORITY"
        return "P4_ROUTINE"

    def recommend_followup_window(self, priority: str) -> str:
        if priority == "P1_CRITICAL":
            return "Within 12–24 hours (Urgent Caseworker Outreach & Safety Patrol)"
        elif priority == "P2_URGENT":
            return "Within 2–3 days (Priority Direct Follow-Up / Legal Aid Review)"
        elif priority == "P3_PRIORITY":
            return "Within 7 days (Scheduled Psychological Support Check-In)"
        else:
            return "Within 14–21 days (Standard Longitudinal Monitoring)"

    def compute_what_changed(
        self,
        case_id: int,
        current_svi: float,
        previous_svi: float,
        current_dims: Dict[str, float],
        previous_dims: Dict[str, float],
        days_interval: float = 3.0
    ) -> WhatChangedOut:
        """
        Synthesizes transparent delta and Top 3 Attention Items for caseworkers.
        """
        svi_delta = round(current_svi - previous_svi, 1)
        velocity, _ = self.calculate_velocity(svi_delta, days_interval)
        trend = "WORSENING" if svi_delta > 4.0 else ("IMPROVING" if svi_delta < -4.0 else "STABLE")

        dimension_changes = []
        for dim, cur in current_dims.items():
            prev = previous_dims.get(dim, cur)
            d_delta = round(cur - prev, 1)
            dimension_changes.append({
                "dimension": dim,
                "previous_score": prev,
                "current_score": cur,
                "delta": d_delta
            })

        # Sort dimension changes by absolute delta descending
        dimension_changes.sort(key=lambda x: abs(x["delta"]), reverse=True)

        new_threats = current_dims.get("THREAT_INTIMIDATION", 0.0) >= 60.0 and (current_dims.get("THREAT_INTIMIDATION", 0.0) - previous_dims.get("THREAT_INTIMIDATION", 0.0) >= 15.0)
        support_deteriorated = current_dims.get("SUPPORT_AVAILABILITY", 50.0) <= 35.0 and (previous_dims.get("SUPPORT_AVAILABILITY", 50.0) - current_dims.get("SUPPORT_AVAILABILITY", 50.0) >= 15.0)
        safety_escalated = current_dims.get("IMMEDIATE_SAFETY", 0.0) >= 70.0

        # Generate Top 3 Attention Items
        top_items: List[WhatNeedsAttentionItem] = []
        rank = 1

        if safety_escalated:
            top_items.append(WhatNeedsAttentionItem(
                rank=rank,
                title="Immediate Safety Concern Elevated",
                description="Complainant disclosed imminent physical peril or armed gathering near residence.",
                severity="RED",
                dimension="IMMEDIATE_SAFETY"
            ))
            rank += 1

        if new_threats:
            top_items.append(WhatNeedsAttentionItem(
                rank=rank,
                title="Witness Intimidation / Coercion Surge",
                description=f"Threat score surged by +{current_dims.get('THREAT_INTIMIDATION', 0.0) - previous_dims.get('THREAT_INTIMIDATION', 0.0):.0f} points demanding FIR withdrawal.",
                severity="RED",
                dimension="THREAT_INTIMIDATION"
            ))
            rank += 1

        if svi_delta >= 10.0:
            top_items.append(WhatNeedsAttentionItem(
                rank=rank,
                title=f"Rapid Distress Score Acceleration (+{svi_delta} pts)",
                description=f"Composite SVI increased from {previous_svi:.0f} to {current_svi:.0f} across recent check-in window.",
                severity="ORANGE",
                dimension="SVI_COMPOSITE"
            ))
            rank += 1

        if support_deteriorated and len(top_items) < 3:
            top_items.append(WhatNeedsAttentionItem(
                rank=rank,
                title="Support System Deficit Reported",
                description="Complainant reported loss or unavailability of trusted family or legal counsel.",
                severity="ORANGE",
                dimension="SUPPORT_AVAILABILITY"
            ))
            rank += 1

        # Fill remaining items if less than 3
        if len(top_items) < 3 and dimension_changes:
            top_dim = dimension_changes[0]
            if top_dim["delta"] > 5.0:
                top_items.append(WhatNeedsAttentionItem(
                    rank=rank,
                    title=f"Elevated Shift in {top_dim['dimension'].replace('_', ' ')}",
                    description=f"Subscore moved from {top_dim['previous_score']:.0f} to {top_dim['current_score']:.0f} (+{top_dim['delta']} pts).",
                    severity="YELLOW",
                    dimension=top_dim["dimension"]
                ))
            elif not top_items:
                top_items.append(WhatNeedsAttentionItem(
                    rank=1,
                    title="Vulnerability Indicators Stable",
                    description="No acute dimensional shifts detected during recent interaction window.",
                    severity="GREEN",
                    dimension="ROUTINE"
                ))

        return WhatChangedOut(
            case_id=case_id,
            current_svi=current_svi,
            previous_svi=previous_svi,
            svi_delta=svi_delta,
            time_interval_days=days_interval,
            velocity=velocity,
            trend=trend,
            dimension_changes=dimension_changes,
            new_threats_reported=new_threats,
            support_deteriorated=support_deteriorated,
            safety_concern_escalated=safety_escalated,
            top_3_attention_items=top_items[:3]
        )

    def evaluate_early_warning(
        self,
        case_id: int,
        current_svi: float,
        previous_svi: float,
        historical_scores: List[float],
        current_dims: Dict[str, float],
        previous_dims: Dict[str, float],
        days_interval: float = 3.0,
        missed_checkins: int = 0,
        safety_override: bool = False
    ) -> EarlyWarningOut:
        """
        Synthesizes Early Warning Score (EWS) using pluggable predictive model.
        """
        svi_delta = max(0.0, current_svi - previous_svi)
        velocity, _ = self.calculate_velocity(current_svi - previous_svi, days_interval)
        persistent_high = self.detect_persistent_distress(historical_scores)
        spikes = [dim for dim, delta in self.detect_dimension_spikes(current_dims, previous_dims)]

        features = {
            "current_svi": current_svi,
            "previous_svi": previous_svi,
            "svi_delta": current_svi - previous_svi,
            "velocity": velocity,
            "persistent_high_distress": persistent_high,
            "dimension_spikes": spikes,
            "missed_checkins": missed_checkins,
            "safety_override": safety_override
        }

        # Rule model prediction
        pred = self.rule_model.predict(features)
        priority = self.determine_operational_priority(
            svi_score=current_svi,
            ews_score=pred["early_warning_score"],
            safety_override=safety_override
        )
        followup_window = self.recommend_followup_window(priority)

        return EarlyWarningOut(
            case_id=case_id,
            current_svi=current_svi,
            risk_level="CRITICAL" if current_svi >= 75 else ("HIGH" if current_svi >= 50 else "MODERATE"),
            early_warning_score=pred["early_warning_score"],
            early_warning_category=pred["category"],
            trend=pred["trend"],
            velocity=velocity,
            confidence=pred["confidence"],
            drivers=pred["drivers"],
            human_review_required=pred["human_review_required"],
            operational_priority=priority,
            recommended_follow_up_window=followup_window,
            safety_override_triggered=safety_override
        )

escalation_engine = EscalationEngine()
