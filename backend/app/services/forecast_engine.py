from typing import List, Dict, Any

class ForecastEngine:
    """
    Support Demand Forecast Engine.
    Estimates operational workload for District and State administration
    based on case escalation velocities and scheduled legal/case milestones.
    NOTE: Explicitly labelled as an OPERATIONAL WORKLOAD FORECAST,
    not a deterministic prediction of crime or human behavior.
    """
    def __init__(self):
        self.disclaimer = (
            "Operational resource allocation forecast only. "
            "Estimates institutional support capacity requirements based on active case trajectories."
        )

    def generate_demand_forecast(self, total_cases: int, high_critical_count: int) -> List[Dict[str, Any]]:
        # Scaled multipliers based on case distribution
        multiplier = max(total_cases / 10.0, 1.0)
        
        counselling_base = int(14 * multiplier + high_critical_count * 1.5)
        safety_base = int(6 * multiplier + high_critical_count * 2.0)
        legal_base = int(9 * multiplier + high_critical_count * 0.8)
        rehab_base = int(4 * multiplier + high_critical_count * 0.5)

        return [
            {
                "support_type": "Psychological Counselling Sessions",
                "current_demand": counselling_base,
                "projected_7d": int(counselling_base * 1.25),
                "projected_14d": int(counselling_base * 1.45),
                "urgency_level": "HIGH"
            },
            {
                "support_type": "Safety & Protection Reviews",
                "current_demand": safety_base,
                "projected_7d": int(safety_base * 1.30),
                "projected_14d": int(safety_base * 1.50),
                "urgency_level": "CRITICAL"
            },
            {
                "support_type": "DLSA Legal Aid Consultations",
                "current_demand": legal_base,
                "projected_7d": int(legal_base * 1.15),
                "projected_14d": int(legal_base * 1.35),
                "urgency_level": "MEDIUM"
            },
            {
                "support_type": "Welfare & Compensation Verification",
                "current_demand": rehab_base,
                "projected_7d": int(rehab_base * 1.10),
                "projected_14d": int(rehab_base * 1.20),
                "urgency_level": "MEDIUM"
            }
        ]

forecast_engine = ForecastEngine()
