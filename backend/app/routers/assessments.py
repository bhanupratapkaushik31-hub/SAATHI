from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
import datetime
from app.database import get_db
from app.models import (
    Case, AssessmentSession, AssessmentResponse, Indicator, VoiceFeature,
    ProtectiveFactor, RiskScore, RiskExplanation, Alert, Intervention, Consent
)
from app.schemas import (
    QuestionItem, StartSessionRequest, SubmitAnswerRequest, RiskScoreOut, SubscoresOut
)
from app.services.nlp_engine import nlp_engine
from app.services.voice_engine import voice_engine
from app.services.safety_engine import safety_engine
from app.services.risk_engine import risk_engine
from app.services.explainability_engine import explainability_engine
from app.services.intervention_engine import intervention_engine

router = APIRouter(prefix="/api/assessments", tags=["Assessments"])

QUESTION_LIBRARY: List[Dict[str, Any]] = [
    {
        "id": "Q1_GENERAL_WELLBEING",
        "domain": "PSYCHOLOGICAL",
        "text_hi": "Pichhle kuch dino mein aap kaisa mehsoos kar rahe hain?",
        "text_en": "How have you been feeling over the past few days?",
        "skippable": True,
        "suggested_options": [
            {"hi": "Theek hoon", "en": "I am feeling okay"},
            {"hi": "Thoda chintit / pareshan", "en": "A bit anxious or troubled"},
            {"hi": "Bahut pareshan", "en": "Extremely distressed"}
        ]
    },
    {
        "id": "Q2_SAFETY_PERCEPTION",
        "domain": "SAFETY",
        "text_hi": "Kya aap abhi apne sthan par surakshit mehsoos kar rahe hain?",
        "text_en": "Do you currently feel safe in your present surroundings?",
        "skippable": True,
        "suggested_options": [
            {"hi": "Haan, surakshit hoon", "en": "Yes, I feel safe"},
            {"hi": "Thoda darr rehta hai", "en": "I feel somewhat unsafe"},
            {"hi": "Bilkul surakshit nahi hoon", "en": "I do not feel safe at all"}
        ]
    },
    {
        "id": "Q3_THREAT_INTIMIDATION",
        "domain": "SAFETY",
        "text_hi": "Kya haal hi mein kisi ne aapko ya aapke parivar ko dhamkane ya dabav banane ki koshish ki?",
        "text_en": "Has anyone recently tried to threaten or pressure you or your family?",
        "skippable": True,
        "suggested_options": [
            {"hi": "Nahi, koi dhamki nahi", "en": "No, no threats"},
            {"hi": "Haan, kal ya pichhle dino dhamki mili", "en": "Yes, threats were issued recently"}
        ]
    },
    {
        "id": "Q4_TRUSTED_SUPPORT",
        "domain": "SOCIAL",
        "text_hi": "Kya aapke paas koi vishwaspatra vyakti ya parivar ka sadasya hai jisse aap baat kar sakein?",
        "text_en": "Do you have a trusted person or family member you can rely on for support?",
        "skippable": True,
        "suggested_options": [
            {"hi": "Haan, parivar saath hai", "en": "Yes, family is with me"},
            {"hi": "Nahi, koi vishwaspatra vyakti nahi", "en": "No, I feel isolated"}
        ]
    },
    {
        "id": "Q5_SLEEP_DISTURBANCE",
        "domain": "PSYCHOLOGICAL",
        "text_hi": "Kya aapko raat ko neend lene mein dikkat ya daravne khayal aate hain?",
        "text_en": "Have you been experiencing sleep difficulties or distressing nightmares?",
        "skippable": True,
        "suggested_options": [
            {"hi": "Neend normal hai", "en": "Sleep is normal"},
            {"hi": "Neend baar baar toot ti hai", "en": "Frequent sleep disruption"}
        ]
    },
    {
        "id": "Q6_FUNCTIONAL_IMPACT",
        "domain": "FUNCTIONAL",
        "text_hi": "Is paristhiti se aapke dainik kaam ya ajeevika par kitna asar pada hai?",
        "text_en": "How much has this situation affected your daily routine or livelihood?",
        "skippable": True,
        "suggested_options": [
            {"hi": "Mamuli asar", "en": "Minor impact"},
            {"hi": "Ghar se nikalna ya kaam karna mushkil hai", "en": "Severe disruption to daily routine"}
        ]
    }
]

@router.get("/questions", response_model=List[QuestionItem])
def get_questions():
    return [
        QuestionItem(
            id=q["id"],
            domain=q["domain"],
            text_hi=q["text_hi"],
            text_en=q["text_en"],
            skippable=q["skippable"],
            suggested_options=q.get("suggested_options")
        )
        for q in QUESTION_LIBRARY
    ]

@router.post("/start")
def start_assessment_session(req: StartSessionRequest, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == req.case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    # Verify active consent exists
    consent = db.query(Consent).filter(Consent.victim_id == case.victim_id, Consent.status == "GRANTED").first()
    if not consent:
        # Create implicit initial consent in prototype demo if not recorded
        consent = Consent(
            victim_id=case.victim_id,
            case_id=case.id,
            status="GRANTED",
            channel=req.channel,
            language=req.language
        )
        db.add(consent)
        db.commit()

    # Count prior sessions
    count = db.query(AssessmentSession).filter(AssessmentSession.case_id == case.id).count()

    session = AssessmentSession(
        case_id=case.id,
        session_number=count + 1,
        channel=req.channel,
        language=req.language,
        status="IN_PROGRESS",
        started_at=datetime.datetime.utcnow()
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    return {
        "session_id": session.id,
        "case_id": case.id,
        "case_number": case.case_number,
        "session_number": session.session_number,
        "first_question": QUESTION_LIBRARY[0]
    }

@router.post("/{session_id}/answer")
def submit_answer(
    session_id: int,
    ans: SubmitAnswerRequest,
    db: Session = Depends(get_db)
):
    session = db.query(AssessmentSession).filter(AssessmentSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Record response
    resp = AssessmentResponse(
        session_id=session.id,
        question_id=ans.question_id,
        domain=ans.domain,
        question_text=ans.question_text,
        response_text=ans.response_text,
        response_audio_url=ans.response_audio_url,
        skipped=ans.skipped,
        preferred_not_to_answer=ans.preferred_not_to_answer,
        timestamp=datetime.datetime.utcnow()
    )
    db.add(resp)
    db.commit()

    # If text provided, run NLP extraction & Safety triage
    safety_alert = None
    next_question = None

    if ans.response_text and not ans.skipped:
        nlp_res = nlp_engine.analyze_text(ans.response_text, language=session.language)
        
        # Save extracted indicators
        for ind in nlp_res["indicators"]:
            ind_record = Indicator(
                session_id=session.id,
                domain=ind["domain"],
                indicator_name=ind["indicator_name"],
                value=ind["value"],
                confidence=ind["confidence"],
                source_type=ind["source_type"],
                quote=ind["quote"],
                timestamp=datetime.datetime.utcnow()
            )
            db.add(ind_record)

        # Save protective factors
        for pf in nlp_res["protective_factors"]:
            pf_record = ProtectiveFactor(
                session_id=session.id,
                factor_name=pf["factor_name"],
                description=pf["description"],
                confidence=pf["confidence"]
            )
            db.add(pf_record)

        db.commit()

        # Run Safety Engine Evaluation
        safety_eval = safety_engine.evaluate_safety(ans.response_text, nlp_res["indicators"])
        if safety_eval.get("stop_assessment"):
            session.status = "ABORTED_SAFETY"
            db.commit()
            return {
                "session_id": session.id,
                "status": "SAFETY_PROTOCOL_ENGAGED",
                "safety_evaluation": safety_eval,
                "next_question": None
            }
        
        if safety_eval.get("branch_to_safety_questions"):
            safety_alert = safety_eval

    # Determine next question in queue
    answered_ids = {r.question_id for r in session.responses}
    for q in QUESTION_LIBRARY:
        if q["id"] not in answered_ids:
            next_question = q
            break

    is_complete = (next_question is None)

    return {
        "session_id": session.id,
        "recorded_response_id": resp.id,
        "is_complete": is_complete,
        "next_question": next_question,
        "safety_alert": safety_alert
    }

@router.post("/{session_id}/complete")
def complete_assessment(session_id: int, db: Session = Depends(get_db)):
    session = db.query(AssessmentSession).filter(AssessmentSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    session.status = "COMPLETED"
    session.completed_at = datetime.datetime.utcnow()

    # Aggregate session data
    indicators = [
        {
            "domain": i.domain,
            "indicator_name": i.indicator_name,
            "value": i.value,
            "confidence": i.confidence,
            "source_type": i.source_type,
            "quote": i.quote,
            "timestamp": i.timestamp.strftime("%Y-%m-%d %H:%M")
        }
        for i in session.indicators
    ]

    pfs = [
        {"factor_name": p.factor_name, "description": p.description}
        for p in session.protective_factors
    ]

    # Synthesize supporting voice features
    has_threat = any("threat" in i["indicator_name"] or "intimidation" in i["indicator_name"] for i in indicators)
    vf = VoiceFeature(
        session_id=session.id,
        speech_rate_wpm=105.0 if has_threat else 122.0,
        pause_ratio=0.36 if has_threat else 0.21,
        response_latency_sec=2.4 if has_threat else 1.2,
        pitch_variance=24.0 if has_threat else 15.0,
        energy_variance=0.18,
        hesitation_count=4 if has_threat else 1,
        confidence="HIGH"
    )
    db.add(vf)
    db.flush()

    # Get historical scores for trajectory
    prev_scores = [
        s.overall_score
        for s in db.query(RiskScore)
        .filter(RiskScore.case_id == session.case_id)
        .order_by(RiskScore.calculated_at.asc())
        .all()
    ]

    # Calculate Subscores and Risk
    subscores = risk_engine.calculate_subscores(indicators, pfs, case_stage=session.case.case_stage)
    risk_res = risk_engine.calculate_risk(
        subscores=subscores,
        voice_features={"confidence": "HIGH"},
        previous_scores=prev_scores,
        completeness_pct=92.0
    )

    # Save Risk Score
    r_score = RiskScore(
        case_id=session.case_id,
        session_id=session.id,
        overall_score=risk_res["overall_score"],
        risk_category=risk_res["risk_category"],
        direction=risk_res["direction"],
        confidence=risk_res["confidence"],
        completeness_pct=risk_res["completeness_pct"],
        psychological_subscore=subscores["psychological"],
        safety_subscore=subscores["safety"],
        social_subscore=subscores["social"],
        functional_subscore=subscores["functional"],
        contextual_subscore=subscores["contextual"],
        protective_subscore=subscores["protective"],
        calculated_at=datetime.datetime.utcnow()
    )
    db.add(r_score)
    db.flush()

    # Generate Explainability artifacts
    what_changed = explainability_engine.generate_what_changed(indicators, [], pfs)
    why_now = explainability_engine.generate_why_now(
        risk_res["overall_score"],
        risk_res["risk_category"],
        indicators,
        session.case.case_stage,
        risk_res["rate_of_change"]
    )
    what_was_heard = explainability_engine.generate_what_was_heard(indicators)
    what_is_unknown = explainability_engine.generate_what_is_unknown(
        [r.domain for r in session.responses],
        [r.question_id for r in session.responses if r.skipped]
    )
    prov_graph = explainability_engine.generate_provenance_graph(indicators, risk_res["risk_category"])

    rexp = RiskExplanation(
        risk_score_id=r_score.id,
        what_changed_json=what_changed,
        why_now_json=why_now,
        what_was_heard_json=what_was_heard,
        what_is_unknown_json=what_is_unknown,
        provenance_graph_json=prov_graph
    )
    db.add(rexp)

    # Trigger Alert if High or Critical
    alert_obj = None
    if risk_res["risk_category"] in ["HIGH", "CRITICAL"]:
        priority = "RED" if risk_res["risk_category"] == "CRITICAL" else "ORANGE"
        alert_obj = Alert(
            case_id=session.case_id,
            risk_score_id=r_score.id,
            priority=priority,
            title=f"{priority} Priority Alert: Intimidation Escalation in {session.case.case_number}",
            description=f"Vulnerability increased to {risk_res['overall_score']:.1f} ({risk_res['risk_category']}). Direct intimidation disclosure recorded.",
            is_escalating=(risk_res["direction"] == "ESCALATING"),
            is_acknowledged=False
        )
        db.add(alert_obj)
        db.flush()

        # Route to closed loop intervention
        support_type = "SAFETY_PROTECTION" if has_threat else "COUNSELLING"
        intervention_engine.create_intervention_record(
            db=db,
            case_id=session.case_id,
            alert_id=alert_obj.id,
            support_type=support_type,
            risk_category=risk_res["risk_category"]
        )

    db.commit()

    return {
        "status": "COMPLETED",
        "session_id": session.id,
        "case_id": session.case_id,
        "case_number": session.case.case_number,
        "risk_score": risk_res["overall_score"],
        "risk_category": risk_res["risk_category"],
        "direction": risk_res["direction"],
        "confidence": risk_res["confidence"],
        "subscores": subscores,
        "alert_created": alert_obj is not None,
        "what_changed": what_changed,
        "why_now": why_now,
        "what_was_heard": what_was_heard,
        "what_is_unknown": what_is_unknown,
        "disclaimer": risk_res["disclaimer"]
    }
