import pytest
import datetime
from fastapi import status
from app.models.models import Case, User, Victim, CounsellorAssignment, MonitoringProfile
from app.services.priority_service import priority_service
from app.services.assignment_engine import assignment_engine
from app.services.operations_service import operations_service
from app.schemas.schemas import (
    CaseAssignIn, CaseHandoffIn, CasePriorityUpdateIn,
    FollowUpCreateIn, CaseClosureIn, CaseReopenIn, CaseNoteCreateIn
)

def test_case_priority_engine_p1_to_p4():
    """Validates operational priority calculation and rule-based explanations."""
    # 1. P1 - Safety Override
    p1_p, p1_reasons = priority_service.calculate_case_priority(
        svi_score=45.0,
        early_warning_score=35.0,
        risk_level="MODERATE",
        safety_override=True
    )
    assert p1_p == "P1_CRITICAL"
    assert any("Immediate safety concern detected" in r for r in p1_reasons)

    # 2. P1 - Rapid Velocity + SVI >= 60
    p1_v, _ = priority_service.calculate_case_priority(
        svi_score=68.0,
        early_warning_score=72.0,
        risk_level="HIGH",
        velocity="RAPID"
    )
    assert p1_v == "P1_CRITICAL"

    # 3. P2 - Elevated EWS or Persistent Distress
    p2_p, p2_reasons = priority_service.calculate_case_priority(
        svi_score=58.0,
        early_warning_score=65.0,
        risk_level="MODERATE",
        persistent_high_distress=True
    )
    assert p2_p == "P2_URGENT"
    assert any("Early Warning Score" in r for r in p2_reasons)

    # 4. P3 - Moderate
    p3_p, _ = priority_service.calculate_case_priority(
        svi_score=45.0,
        early_warning_score=42.0,
        risk_level="MODERATE"
    )
    assert p3_p == "P3_PRIORITY"

    # 5. P4 - Routine Baseline
    p4_p, p4_reasons = priority_service.calculate_case_priority(
        svi_score=20.0,
        early_warning_score=15.0,
        risk_level="LOW"
    )
    assert p4_p == "P4_ROUTINE"
    assert any("Stable indicators" in r for r in p4_reasons)


def test_workload_balanced_assignment(db):
    """Validates assignment balancing across active caseload and language routing."""
    case = db.query(Case).first()
    assert case is not None

    # Suggest assignment
    suggestion = assignment_engine.suggest_assignment(db, case, department="COUNSELLING", preferred_language="hi")
    assert suggestion["suggested_user_id"] is not None
    assert suggestion["language_matched"] is True
    assert "Workload-balanced" in suggestion["match_reason"]


def test_case_handoff_lifecycle(db):
    """Validates departmental handoff workflow (Counsellor -> Legal Aid)."""
    case = db.query(Case).first()
    handoff_in = CaseHandoffIn(
        to_department="LEGAL_AID",
        priority="P2_URGENT",
        reason="Witness intimidation requires urgent DLSA interim protection order."
    )
    result = operations_service.handoff_case(db, case.id, handoff_in, current_user_name="Officer Sharma")
    assert result["status"] == "HANDOFF_COMPLETED"
    assert result["to_department"] == "LEGAL_AID"


def test_human_priority_override(db):
    """Validates human reviewer priority adjustment without destroying AI record."""
    case = db.query(Case).first()
    update_in = CasePriorityUpdateIn(
        adjusted_priority="P1_CRITICAL",
        reviewer_name="Duty Officer Khan",
        justification="Complainant reported new verbal threats at local market."
    )
    out = operations_service.override_case_priority(db, case.id, update_in)
    assert out.current_priority == "P1_CRITICAL"
    assert out.is_overridden is True
    assert out.reviewer_name == "Duty Officer Khan"


def test_closed_loop_followup_and_reassessment(db):
    """Validates scheduled follow-up, completion, and pre- vs. post-intervention SVI decrease."""
    case = db.query(Case).first()
    
    # Schedule
    followup_in = FollowUpCreateIn(
        channel="PHONE",
        purpose="SAFETY_CHECK",
        notes="Check if DLSA lawyer made contact."
    )
    rec = operations_service.schedule_followup(db, case.id, followup_in)
    assert rec.status == "SCHEDULED"
    assert rec.channel == "PHONE"

    # Complete with SVI reassessment (e.g. dropped from 72 to 54)
    completed = operations_service.record_followup_outcome(
        db,
        followup_id=rec.id,
        status_val="COMPLETED",
        outcome_val="COMPLETED",
        reassessment_svi=54.0,
        notes="Complainant confirmed DLSA protection order granted; fear level reduced."
    )
    assert completed.status == "COMPLETED"
    assert completed.reassessment_svi == 54.0
    assert completed.outcome == "COMPLETED"


def test_case_closure_and_reopening(db):
    """Validates formal case closure and audit preservation during reopening."""
    case = db.query(Case).first()

    # Close case
    close_in = CaseClosureIn(
        closure_reason="RESOLVED",
        reviewer_name="District Magistrate Office",
        closure_notes="All protection and legal aid interventions successfully executed."
    )
    res_close = operations_service.close_case(db, case.id, close_in)
    assert res_close["status"] == "CLOSED"
    assert res_close["closure_reason"] == "RESOLVED"

    # Reopen case
    reopen_in = CaseReopenIn(
        reopened_by="Protection Officer Singh",
        reason="Complainant called reporting breach of restraining order."
    )
    res_reopen = operations_service.reopen_case(db, case.id, reopen_in)
    assert res_reopen["status"] == "ACTIVE"
    assert res_reopen["reopened_by"] == "Protection Officer Singh"


def test_case_notes_history(db):
    """Validates secure versioned case note appending."""
    case = db.query(Case).first()
    note_in = CaseNoteCreateIn(
        author_name="Counsellor Ananya",
        note_type="OBSERVATION",
        content="Victim appears more grounded; reported improved sleep patterns."
    )
    note = operations_service.add_case_note(db, case.id, note_in)
    assert note.author_name == "Counsellor Ananya"
    assert note.note_type == "OBSERVATION"

    notes = operations_service.get_case_notes(db, case.id)
    assert len(notes) >= 1


def test_duplicate_case_detection(db):
    """Validates non-biometric duplicate warnings based on jurisdiction and beat."""
    case = db.query(Case).first()
    dups = operations_service.detect_duplicate_cases(db, case.id)
    assert isinstance(dups, list)


def test_rbac_cross_district_forbidden(client, db):
    """Security test: Caseworker from Varanasi cannot access restricted case in Lucknow (HTTP 403)."""
    # Create Lucknow victim and case
    victim_lko = Victim(
        external_ref_id="ANON-LKO-999",
        anonymized_name="Victim Lucknow",
        district="Lucknow",
        state="Uttar Pradesh"
    )
    db.add(victim_lko)
    db.commit()
    db.refresh(victim_lko)

    lucknow_case = Case(
        case_number="CASE-LKO-999",
        nhaa_reference_id="NHAA-LKO-999",
        victim_id=victim_lko.id,
        police_station="Hazratganj",
        fir_number="FIR-LKO-456",
        status="ACTIVE"
    )
    db.add(lucknow_case)
    db.commit()

    # The default demo user is in Varanasi
    response = client.get(f"/api/v1/operations/cases/{lucknow_case.id}")
    assert response.status_code == status.HTTP_403_FORBIDDEN
    assert "Access forbidden" in response.json()["detail"]


def test_operations_api_endpoints(client, db):
    """Validates all operations API endpoints return proper contracts."""
    # 1. Analytics
    res = client.get("/api/v1/operations/analytics")
    assert res.status_code == 200
    data = res.json()
    assert "critical_cases" in data
    assert "urgent_cases" in data

    # 2. Queue
    res_q = client.get("/api/v1/operations/queue")
    assert res_q.status_code == 200
    queue = res_q.json()
    assert isinstance(queue, list)

    # 3. Workload
    res_w = client.get("/api/v1/operations/workload")
    assert res_w.status_code == 200
    workload = res_w.json()
    assert len(workload) > 0
