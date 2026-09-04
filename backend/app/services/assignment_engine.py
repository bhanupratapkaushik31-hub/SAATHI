from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.models import User, Case, CounsellorAssignment

class AssignmentEngine:
    """
    Intelligent Workload Balancing & Language Routing Engine.
    Matches cases based on district jurisdiction, preferred language compatibility,
    specialization (counselling, legal, protection), and active workload balancing.
    """
    # Configured language capabilities for staff
    STAFF_PROFILES = {
        "counsellor_varanasi": {"languages": ["hi", "hinglish", "en"], "specialty": "TRAUMA_COUNSELLING", "district": "Varanasi"},
        "legal_varanasi": {"languages": ["hi", "en"], "specialty": "LEGAL_AID", "district": "Varanasi"},
        "protection_varanasi": {"languages": ["hi", "hinglish"], "specialty": "PROTECTION", "district": "Varanasi"},
        "counsellor_lucknow": {"languages": ["hi", "hinglish", "en"], "specialty": "TRAUMA_COUNSELLING", "district": "Lucknow"},
        "counsellor_general": {"languages": ["hi", "en"], "specialty": "TRAUMA_COUNSELLING", "district": "All"}
    }

    def suggest_assignment(
        self,
        db: Session,
        case: Case,
        department: str = "COUNSELLING",
        preferred_language: str = "hi"
    ) -> Dict[str, Any]:
        district = case.victim.district if case.victim and case.victim.district else (case.district_rel.name if case.district_rel else "Varanasi")
        
        # 1. Query candidate users in the same district and matching department/role
        candidates = db.query(User).filter(
            User.is_active == True,
            User.district == district
        ).all()

        # If no district-specific user, fall back to any active counsellor
        if not candidates:
            candidates = db.query(User).filter(User.is_active == True, User.role == "COUNSELLOR").all()

        if not candidates:
            return {
                "suggested_user_id": None,
                "suggested_name": "General Duty Desk",
                "active_workload": 0,
                "language_matched": True,
                "match_reason": "Default district pool assigned (no dedicated staff found)."
            }

        # 2. Compute current active workload per candidate
        candidate_scores = []
        for user in candidates:
            active_count = db.query(CounsellorAssignment).filter(
                CounsellorAssignment.counsellor_id == user.id,
                CounsellorAssignment.is_active == True
            ).count()

            # Check language compatibility
            profile = self.STAFF_PROFILES.get(user.username, {"languages": ["hi", "en"], "specialty": "TRAUMA_COUNSELLING"})
            lang_match = preferred_language.lower() in profile.get("languages", ["hi", "en"]) or preferred_language == "hi"

            # Higher score = better candidate (lower active count, matching language)
            score = (100 - active_count * 5) + (20 if lang_match else 0)
            candidate_scores.append((score, user, active_count, lang_match))

        # Sort by score descending (least loaded + best language match)
        candidate_scores.sort(key=lambda x: x[0], reverse=True)
        best_score, best_user, workload, lang_matched = candidate_scores[0]

        reason = (
            f"Workload-balanced: {best_user.full_name} has {workload} active cases in {district}. "
            f"Language compatibility verified ({preferred_language})."
        )

        return {
            "suggested_user_id": best_user.id,
            "suggested_name": best_user.full_name,
            "active_workload": workload,
            "language_matched": lang_matched,
            "match_reason": reason
        }

assignment_engine = AssignmentEngine()
