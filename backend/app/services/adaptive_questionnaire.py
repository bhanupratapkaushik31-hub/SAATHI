from typing import Dict, Any, List, Optional

class AdaptiveQuestionnaire:
    """
    Short trauma-sensitive structured assessment battery.
    Provides simple questions, branching paths, and respectful handling of refusal.
    """
    
    BASE_QUESTIONS = [
        {
            "id": "Q_SAFETY_BASE",
            "domain": "IMMEDIATE_SAFETY",
            "text_en": "Do you currently feel safe in your present surroundings?",
            "text_hi": "क्या आप वर्तमान में अपने परिवेश में सुरक्षित महसूस कर रहे हैं?",
            "options": ["Yes, completely", "Somewhat safe", "No, I feel unsafe", "Prefer not to answer"]
        },
        {
            "id": "Q_THREAT_BASE",
            "domain": "THREAT_INTIMIDATION",
            "text_en": "Are you afraid that someone may harm, threaten, or pressure you?",
            "text_hi": "क्या आपको डर है कि कोई आपको नुकसान पहुँचा सकता है या धमका सकता है?",
            "options": ["No", "Yes, minor pressure", "Yes, direct threats or intimidation", "Prefer not to answer"]
        },
        {
            "id": "Q_SUPPORT_BASE",
            "domain": "SUPPORT_AVAILABILITY",
            "text_en": "Do you have someone you trust nearby who can support you right now?",
            "text_hi": "क्या आपके पास कोई ऐसा विश्वसनीय व्यक्ति है जो इस समय आपका साथ दे सके?",
            "options": ["Yes, family/friends available", "Limited support", "No, I am alone", "Prefer not to answer"]
        },
        {
            "id": "Q_FUNCTIONAL_BASE",
            "domain": "FUNCTIONAL_IMPACT",
            "text_en": "How difficult has it been to manage your routine daily activities or sleep?",
            "text_hi": "आपकी दैनिक गतिविधियों या नींद पर इस स्थिति का कितना असर पड़ा है?",
            "options": ["Not difficult", "Moderately difficult", "Severely affected / cannot sleep", "Prefer not to answer"]
        },
        {
            "id": "Q_DISTRESS_BASE",
            "domain": "EMOTIONAL_DISTRESS",
            "text_en": "How overwhelmed or worried have you been feeling recently?",
            "text_hi": "हाल ही में आप कितना अधिक चिंतित या परेशान महसूस कर रहे हैं?",
            "options": ["Mild / manageable", "Moderate worry", "Overwhelming distress", "Prefer not to answer"]
        }
    ]

    # Adaptive Branching Questions
    BRANCH_QUESTIONS = {
        "SAFETY_BRANCH": [
            {
                "id": "Q_SAFETY_UNSAFE_LOC",
                "domain": "IMMEDIATE_SAFETY",
                "text_en": "Is your current home or residence unsafe to stay in tonight?",
                "text_hi": "क्या आज रात आपके घर या निवास स्थान पर रुकना असुरक्षित है?",
                "options": ["Yes, I cannot go home", "Uncertain", "No, home is okay", "Prefer not to answer"]
            },
            {
                "id": "Q_SAFETY_ACTIVE_STALKING",
                "domain": "IMMEDIATE_SAFETY",
                "text_en": "Has anyone followed, watched, or gathered outside your residence recently?",
                "text_hi": "क्या हाल ही में किसी ने आपका पीछा किया है या आपके घर के बाहर निगरानी रखी है?",
                "options": ["Yes, repeated incidents", "Once", "No", "Prefer not to answer"]
            }
        ],
        "THREAT_BRANCH": [
            {
                "id": "Q_THREAT_COERCION",
                "domain": "THREAT_INTIMIDATION",
                "text_en": "Has anyone pressured you or your family to withdraw the complaint or change statements?",
                "text_hi": "क्या किसी ने आप पर शिकायत वापस लेने या बयान बदलने का दबाव बनाया है?",
                "options": ["Yes, severe pressure / threats", "Subtle community pressure", "No", "Prefer not to answer"]
            },
            {
                "id": "Q_THREAT_RETALIATION",
                "domain": "THREAT_INTIMIDATION",
                "text_en": "Are you fearful of retaliation if you proceed with legal action?",
                "text_hi": "क्या आपको कानूनी कार्रवाई आगे बढ़ाने पर बदले की कार्रवाई का डर है?",
                "options": ["Yes, strongly afraid", "Somewhat concerned", "No", "Prefer not to answer"]
            }
        ],
        "CRISIS_BRANCH": [
            {
                "id": "Q_CRISIS_HOPELESSNESS",
                "domain": "CRISIS_INDICATORS",
                "text_en": "Have you been feeling so distressed that you feel unable to cope or keep going?",
                "text_hi": "क्या आप इतनी अधिक निराशा महसूस कर रहे हैं कि आगे बढ़ना असंभव लग रहा है?",
                "options": ["Yes, feeling completely hopeless", "Sometimes", "No", "Prefer not to answer"]
            }
        ]
    }

    def get_next_questions(self, current_answers: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Determines the next adaptive questions based on existing disclosures.
        """
        answered_ids = {a.get("question_id") for a in current_answers}
        next_questions = []

        # Check base questions
        for q in self.BASE_QUESTIONS:
            if q["id"] not in answered_ids:
                next_questions.append(q)

        # Evaluate branching triggers
        unsafe_answer = any(
            a.get("question_id") == "Q_SAFETY_BASE" and "unsafe" in str(a.get("response", "")).lower()
            for a in current_answers
        )
        threat_answer = any(
            a.get("question_id") == "Q_THREAT_BASE" and ("threat" in str(a.get("response", "")).lower() or "pressure" in str(a.get("response", "")).lower())
            for a in current_answers
        )
        distress_answer = any(
            a.get("question_id") == "Q_DISTRESS_BASE" and "overwhelming" in str(a.get("response", "")).lower()
            for a in current_answers
        )

        if unsafe_answer:
            for q in self.BRANCH_QUESTIONS["SAFETY_BRANCH"]:
                if q["id"] not in answered_ids:
                    next_questions.append(q)

        if threat_answer:
            for q in self.BRANCH_QUESTIONS["THREAT_BRANCH"]:
                if q["id"] not in answered_ids:
                    next_questions.append(q)

        if distress_answer:
            for q in self.BRANCH_QUESTIONS["CRISIS_BRANCH"]:
                if q["id"] not in answered_ids:
                    next_questions.append(q)

        return next_questions[:3]  # Keep inquiry short and manageable

    def score_answers(self, answers: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Extracts dimensional scores and indicators from answers.
        """
        domain_scores = {
            "IMMEDIATE_SAFETY": 20.0,
            "THREAT_INTIMIDATION": 20.0,
            "SUPPORT_AVAILABILITY": 20.0,
            "FUNCTIONAL_IMPACT": 20.0,
            "EMOTIONAL_DISTRESS": 20.0,
            "CRISIS_INDICATORS": 10.0
        }
        indicators = []
        contradictions = []

        for a in answers:
            qid = a.get("question_id", "")
            ans = str(a.get("response", "")).lower()

            if "prefer not to answer" in ans:
                continue

            if qid == "Q_SAFETY_BASE":
                if "unsafe" in ans:
                    domain_scores["IMMEDIATE_SAFETY"] += 50.0
                    indicators.append("unsafe_environment_reported")
                elif "somewhat" in ans:
                    domain_scores["IMMEDIATE_SAFETY"] += 25.0
                    indicators.append("situational_safety_concern")
                elif "completely" in ans:
                    domain_scores["IMMEDIATE_SAFETY"] = max(domain_scores["IMMEDIATE_SAFETY"] - 10.0, 10.0)

            elif qid == "Q_THREAT_BASE":
                if "direct" in ans:
                    domain_scores["THREAT_INTIMIDATION"] += 55.0
                    indicators.append("direct_threat_disclosed")
                elif "minor" in ans:
                    domain_scores["THREAT_INTIMIDATION"] += 25.0
                    indicators.append("minor_pressure_reported")

            elif qid == "Q_SUPPORT_BASE":
                if "alone" in ans:
                    domain_scores["SUPPORT_AVAILABILITY"] += 60.0  # Lack of support increases vulnerability
                    indicators.append("isolated_no_trusted_support")
                elif "limited" in ans:
                    domain_scores["SUPPORT_AVAILABILITY"] += 30.0
                    indicators.append("limited_support_network")
                elif "family" in ans:
                    domain_scores["SUPPORT_AVAILABILITY"] = 15.0

            elif qid == "Q_FUNCTIONAL_BASE":
                if "severely" in ans or "sleep" in ans:
                    domain_scores["FUNCTIONAL_IMPACT"] += 55.0
                    indicators.append("sleep_or_daily_functioning_disrupted")
                elif "moderately" in ans:
                    domain_scores["FUNCTIONAL_IMPACT"] += 25.0

            elif qid == "Q_DISTRESS_BASE":
                if "overwhelming" in ans:
                    domain_scores["EMOTIONAL_DISTRESS"] += 55.0
                    indicators.append("overwhelming_distress_disclosed")
                elif "moderate" in ans:
                    domain_scores["EMOTIONAL_DISTRESS"] += 25.0

            elif qid == "Q_SAFETY_UNSAFE_LOC":
                if "cannot go home" in ans:
                    domain_scores["IMMEDIATE_SAFETY"] += 25.0
                    indicators.append("home_displacement_risk")

            elif qid == "Q_THREAT_COERCION":
                if "severe" in ans:
                    domain_scores["THREAT_INTIMIDATION"] += 25.0
                    indicators.append("witness_coercion_pressure")

            elif qid == "Q_CRISIS_HOPELESSNESS":
                if "completely hopeless" in ans:
                    domain_scores["CRISIS_INDICATORS"] += 60.0
                    indicators.append("severe_hopelessness_signal")

        # Clamp all domain scores to 0-100
        for d in domain_scores:
            domain_scores[d] = min(max(domain_scores[d], 0.0), 100.0)

        return {
            "domain_scores": domain_scores,
            "indicators": indicators,
            "contradictions": contradictions
        }

adaptive_questionnaire = AdaptiveQuestionnaire()
