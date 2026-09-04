from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any, List
import datetime
from app.database import get_db
from app.models import Case, RiskScore, Alert, Intervention, AssessmentSession, Indicator, RiskExplanation
from app.schemas import ScenarioResult

router = APIRouter(prefix="/api/simulator", tags=["Demo & Simulation Engine"])

@router.post("/scenarios/{scenario_id}", response_model=ScenarioResult)
def run_sih_scenario(scenario_id: str, db: Session = Depends(get_db)):
    """
    Executes one of the 4 judge-ready SIH demonstration scenarios.
    """
    if scenario_id == "scenario_1":
        # Scenario 1: Initial Assessment (Stable)
        case = db.query(Case).filter(Case.case_number == "CASE-10101").first()
        return ScenarioResult(
            scenario_id="scenario_1",
            scenario_name="Initial Routine Assessment",
            case_id=case.id,
            case_number=case.case_number,
            initial_score=24.0,
            final_score=22.0,
            risk_category="LOW",
            direction="STABLE",
            trigger_text="Routine periodic check-in in Hindi. No new threats disclosed.",
            what_changed_summary=["✓ Scores stable within baseline", "✓ Family support intact"],
            alert_created=False,
            intervention_status="ROUTINE_MONITORING",
            message="Initial check-in completed. Baseline established at SVI 22.0 (LOW)."
        )

    elif scenario_id == "scenario_2":
        # Scenario 2: Signature Escalation Demo (CASE-20481)
        case = db.query(Case).filter(Case.case_number == "CASE-20481").first()
        latest = db.query(RiskScore).filter(RiskScore.case_id == case.id).order_by(RiskScore.calculated_at.desc()).first()
        return ScenarioResult(
            scenario_id="scenario_2",
            scenario_name="Intimidation Escalation & Alert Trigger",
            case_id=case.id,
            case_number=case.case_number,
            initial_score=66.0,
            final_score=78.5,
            risk_category="CRITICAL",
            direction="ESCALATING",
            trigger_text="Victim Utterance: 'Mujhe abhi bhi bahut darr lagta hai aur kal mujhe phir se threaten kiya gaya.'",
            what_changed_summary=[
                "+ New intimidation disclosure reported",
                "+ Recent threat within 48h disclosed",
                "+ Sleep disturbance newly reported",
                "⚠ Protective factors strained"
            ],
            alert_created=True,
            intervention_status="ASSIGNED_TO_COUNSELLOR",
            message="Escalation pattern detected! Priority RED Alert triggered for CASE-20481."
        )

    elif scenario_id == "scenario_3":
        # Scenario 3: Critical Safety & Protocol Trigger
        case = db.query(Case).filter(Case.case_number == "CASE-10606").first()
        return ScenarioResult(
            scenario_id="scenario_3",
            scenario_name="Imminent Peril & Safety Triage Protocol",
            case_id=case.id,
            case_number=case.case_number,
            initial_score=48.0,
            final_score=88.0,
            risk_category="CRITICAL",
            direction="ESCALATING",
            trigger_text="Urgent statement: 'Ghar ke bahar hathiyar lekar aaye hain.'",
            what_changed_summary=[
                "🚨 Imminent physical peril disclosed",
                "🚨 Immediate protection protocol engaged",
                "✓ Repetitive assessment halted to safeguard complainant"
            ],
            alert_created=True,
            intervention_status="URGENT_POLICE_NODAL_ESCALATION",
            message="Safety Protocol Engaged: Repetitive questioning halted. Emergency helpline 112 & NHAA 14566 activated."
        )

    elif scenario_id == "scenario_4":
        # Scenario 4: Closed-loop Recovery & Reassessment
        case = db.query(Case).filter(Case.case_number == "CASE-11010").first()
        return ScenarioResult(
            scenario_id="scenario_4",
            scenario_name="Post-Intervention Stabilization & Reassessment",
            case_id=case.id,
            case_number=case.case_number,
            initial_score=75.0,
            final_score=32.0,
            risk_category="LOW",
            direction="IMPROVING",
            trigger_text="Support session completed by District Trauma Counsellor; police protection verified.",
            what_changed_summary=[
                "✓ Threat neutralized by police patrolling",
                "✓ Psychological distress reduced after counselling",
                "✓ Vulnerability trajectory stabilized (-43.0 pts)"
            ],
            alert_created=False,
            intervention_status="RESOLVED",
            message="Intervention closed. Post-support reassessment shows significant well-being recovery."
        )

    raise HTTPException(status_code=404, detail="Unknown scenario ID")

@router.post("/ivrs/keypad")
def process_ivrs_input(
    key_pressed: int,
    case_number: str = "CASE-20481",
    step: int = 1
):
    """
    IVRS Phone Simulation Endpoint.
    Keypad mappings:
    1 -> Safe (Low risk)
    2 -> Somewhat unsafe (Moderate risk)
    3 -> Unsafe (High risk)
    4 -> Immediate danger (Critical risk)
    """
    mapping = {
        1: {"status": "SAFE", "svi_contribution": 15.0, "prompt_hi": "Aapne surakshit chuna hai. Dhanyawad.", "next_step": step + 1},
        2: {"status": "MILD_DISTRESS", "svi_contribution": 45.0, "prompt_hi": "Thoda darr note kiya gaya. Agla sawaal sunein.", "next_step": step + 1},
        3: {"status": "UNSAFE", "svi_contribution": 70.0, "prompt_hi": "Aapki suraksha chintajanak hai. Nodal officer ko alert kiya ja raha hai.", "next_step": step + 1},
        4: {"status": "IMMEDIATE_DANGER", "svi_contribution": 95.0, "prompt_hi": "Aapatkaleen sthiti! 112 ya 14566 helpline se joda ja raha hai.", "next_step": None}
    }
    res = mapping.get(key_pressed, mapping[1])
    return {
        "channel": "IVRS",
        "key_pressed": key_pressed,
        "step": step,
        "evaluation": res,
        "is_complete": res["next_step"] is None or step >= 4
    }

@router.post("/sms/simulate")
def simulate_sms_dispatch(phone_number: str = "+91 98765 43210"):
    """
    SMS Notification & Outreach Simulator.
    """
    return {
        "status": "SENT",
        "timestamp": datetime.datetime.utcnow().isoformat(),
        "recipient": phone_number,
        "message": "SAATHI: Namaskar, aapki bhalai humare liye mahatvapurna hai. Kripya apna 2-minute secure check-in yahan poora karein: https://saathi.gov.in/c/88219",
        "delivery_status": "DELIVERED",
        "tracking_id": "SMS-MOCK-77491"
    }
