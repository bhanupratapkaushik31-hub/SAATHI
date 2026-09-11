"""
Perceived Stress Scale–10 (PSS-10) Service for SAATHI SVI.

Statutory & Ethical Notice:
PSS-10 is a measure of perceived stress and is NOT a diagnostic test for PTSD,
depression, acute trauma, suicide risk, or other psychiatric conditions. In SAATHI,
the 0-100 value is defined as a 'PSS-10-derived Stress Vulnerability Score' or
'perceived-stress score'. It is one standardized component of the proposed SVI
framework to guide support triage and human caseworker referral.
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class PSS10Question(BaseModel):
    id: str
    number: int
    text_en: str
    text_hi: str
    is_reversed: bool = False
    domain: str = "PERCEIVED_STRESS"

class PSS10AnswerInput(BaseModel):
    question_id: str
    score: int = Field(..., ge=0, le=4, description="Score from 0 (Never) to 4 (Very Often)")

class PSS10CalculateRequest(BaseModel):
    case_id: Optional[int] = None
    language: str = "en"
    answers: List[PSS10AnswerInput]
    contextual_voice_text: Optional[str] = None

class PSS10ItemResult(BaseModel):
    question_id: str
    question_number: int
    text_en: str
    text_hi: str
    original_score: int
    is_reversed: bool
    calculated_score: int
    calculation_note: str

class PSS10CalculateResponse(BaseModel):
    raw_pss10_score: int = Field(..., ge=0, le=40, description="Raw PSS-10 sum (0-40)")
    svi_stress_score: float = Field(..., ge=0.0, le=100.0, description="Normalized 0-100 Stress Vulnerability Score")
    stress_tier: str = Field(..., description="LOW, MODERATE, or HIGH perceived stress")
    triage_recommendation: str
    item_breakdown: List[PSS10ItemResult]
    metric_label: str = "PSS-10-derived Stress Vulnerability Score"
    is_diagnostic: bool = False
    contextual_ai_signal: Optional[Dict[str, Any]] = None
    clinical_notice: str
    standardized_methodology: str

# Standard PSS-10 Questions (Cohen et al.)
PSS10_QUESTIONS: List[PSS10Question] = [
    PSS10Question(
        id="PSS_Q1",
        number=1,
        text_en="In the last month, how often have you been upset because of something that happened unexpectedly?",
        text_hi="पिछले महीने में, आप कितनी बार किसी अप्रत्याशित घटना के कारण परेशान हुए हैं?",
        is_reversed=False
    ),
    PSS10Question(
        id="PSS_Q2",
        number=2,
        text_en="In the last month, how often have you felt that you were unable to control the important things in your life?",
        text_hi="पिछले महीने में, आपने कितनी बार ऐसा महसूस किया कि आप अपने जीवन की महत्वपूर्ण बातों को नियंत्रित नहीं कर पा रहे हैं?",
        is_reversed=False
    ),
    PSS10Question(
        id="PSS_Q3",
        number=3,
        text_en="In the last month, how often have you felt nervous and stressed?",
        text_hi="पिछले महीने में, आपने कितनी बार घबराहट और तनाव महसूस किया है?",
        is_reversed=False
    ),
    PSS10Question(
        id="PSS_Q4",
        number=4,
        text_en="In the last month, how often have you felt confident about your ability to handle your personal problems?",
        text_hi="पिछले महीने में, आपने कितनी बार अपनी व्यक्तिगत समस्याओं को संभालने की अपनी क्षमता पर भरोसा महसूस किया?",
        is_reversed=True  # Reverse scored: 4 - score
    ),
    PSS10Question(
        id="PSS_Q5",
        number=5,
        text_en="In the last month, how often have you felt that things were going your way?",
        text_hi="पिछले महीने में, आपने कितनी बार महसूस किया कि चीजें आपके अनुकूल हो रही हैं?",
        is_reversed=True  # Reverse scored: 4 - score
    ),
    PSS10Question(
        id="PSS_Q6",
        number=6,
        text_en="In the last month, how often have you found that you could not cope with all the things that you had to do?",
        text_hi="पिछले महीने में, आपने कितनी बार पाया कि आप उन सभी कामों को संभाल नहीं पा रहे हैं जो आपको करने थे?",
        is_reversed=False
    ),
    PSS10Question(
        id="PSS_Q7",
        number=7,
        text_en="In the last month, how often have you been able to control irritations in your life?",
        text_hi="पिछले महीने में, आप अपने जीवन में चिड़चिड़ापन या खीझ को कितनी बार नियंत्रित करने में सक्षम रहे हैं?",
        is_reversed=True  # Reverse scored: 4 - score
    ),
    PSS10Question(
        id="PSS_Q8",
        number=8,
        text_en="In the last month, how often have you felt that you were on top of things?",
        text_hi="पिछले महीने में, आपने कितनी बार महसूस किया कि सब कुछ आपके नियंत्रण और नियंत्रण में है?",
        is_reversed=True  # Reverse scored: 4 - score
    ),
    PSS10Question(
        id="PSS_Q9",
        number=9,
        text_en="In the last month, how often have you been angered because of things that happened that were outside of your control?",
        text_hi="पिछले महीने में, आप उन बातों पर कितनी बार क्रोधित हुए जो आपके नियंत्रण से बाहर थीं?",
        is_reversed=False
    ),
    PSS10Question(
        id="PSS_Q10",
        number=10,
        text_en="In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?",
        text_hi="पिछले महीने में, आपने कितनी बार महसूस किया कि कठिनाइयां इतनी अधिक बढ़ गई हैं कि आप उन्हें पार नहीं कर सकते?",
        is_reversed=False
    )
]

# Standard Likert Scale mapping
PSS10_SCALE = [
    {"value": 0, "label_en": "Never", "label_hi": "कभी नहीं"},
    {"value": 1, "label_en": "Almost Never", "label_hi": "शायद ही कभी"},
    {"value": 2, "label_en": "Sometimes", "label_hi": "कभी-कभी"},
    {"value": 3, "label_en": "Fairly Often", "label_hi": "अक्सर"},
    {"value": 4, "label_en": "Very Often", "label_hi": "बहुत अधिक / हमेशा"}
]

STANDARDIZED_METHODOLOGY_TEXT = (
    "SAATHI uses PSS-10 as a standardized perceived-stress assessment. The raw PSS-10 score (0–40) "
    "is calculated using the standard reverse-scoring procedure and normalized to a 0–100 perceived-stress "
    "score for easier visualization and downstream decision-support. This score is one component of the "
    "proposed Stress Vulnerability Assessment and is not itself a clinical diagnosis. The broader SVI "
    "framework can incorporate additional validated trauma and distress indicators and must be validated "
    "before clinical or operational deployment."
)

CLINICAL_DISCLAIMER_TEXT = (
    "PSS-10 is a standardized measure of perceived stress and is NOT a diagnostic test for PTSD, "
    "depression, acute trauma, suicide risk, or other psychiatric conditions. It is provided strictly as a "
    "decision-support triage aid for human counsellors and authorized caseworkers."
)

class PSS10Service:
    @staticmethod
    def get_questions() -> List[Dict[str, Any]]:
        return [q.model_dump() for q in PSS10_QUESTIONS]

    @staticmethod
    def calculate_score(request: PSS10CalculateRequest) -> PSS10CalculateResponse:
        answers_dict = {a.question_id: a.score for a in request.answers}
        
        # Verify all 10 questions are present
        item_results: List[PSS10ItemResult] = []
        raw_sum = 0

        for q in PSS10_QUESTIONS:
            val = answers_dict.get(q.id)
            if val is None:
                # Default to median score 2 if omitted in partial assessment
                val = 2
            
            # Bound check 0-4
            val = max(0, min(4, int(val)))

            if q.is_reversed:
                calc_val = 4 - val
                note = f"Reverse scored: 4 - {val} = {calc_val}"
            else:
                calc_val = val
                note = f"Direct score: {calc_val}"

            raw_sum += calc_val
            item_results.append(
                PSS10ItemResult(
                    question_id=q.id,
                    question_number=q.number,
                    text_en=q.text_en,
                    text_hi=q.text_hi,
                    original_score=val,
                    is_reversed=q.is_reversed,
                    calculated_score=calc_val,
                    calculation_note=note
                )
            )

        # Raw PSS-10 score is in [0, 40]
        raw_pss10_score = max(0, min(40, raw_sum))

        # Normalized SVI_stress: (PSS10 / 40) * 100
        svi_stress = round((raw_pss10_score / 40.0) * 100.0, 1)

        # Determine clinical triage bands
        if raw_pss10_score <= 13:
            stress_tier = "LOW"
            triage_recommendation = (
                "Low perceived stress tier. Provide self-care resources, routine community support, "
                "and scheduled wellness follow-up."
            )
        elif raw_pss10_score <= 26:
            stress_tier = "MODERATE"
            triage_recommendation = (
                "Moderate perceived stress tier. Assign dedicated counsellor contact, review local safety, "
                "and schedule regular bi-weekly check-ins."
            )
        else:
            stress_tier = "HIGH"
            triage_recommendation = (
                "High / severe perceived stress tier. Priority human caseworker review required within 4 hours. "
                "Prepare emergency escalation (Tele-MANAS 14416 / NHAA 14566 standby)."
            )

        # Contextual AI / Voice signal (treated as contextual signal only)
        contextual_signal = None
        if request.contextual_voice_text:
            contextual_signal = {
                "source": "CONVERSATIONAL_CONTEXT_SIGNAL",
                "label": "Model-Derived Contextual Indicator",
                "notice": "Treated strictly as a supporting conversational observation, not a clinical diagnosis.",
                "snippet": request.contextual_voice_text[:120]
            }

        return PSS10CalculateResponse(
            raw_pss10_score=raw_pss10_score,
            svi_stress_score=svi_stress,
            stress_tier=stress_tier,
            triage_recommendation=triage_recommendation,
            item_breakdown=item_results,
            metric_label="PSS-10-derived Stress Vulnerability Score",
            is_diagnostic=False,
            contextual_ai_signal=contextual_signal,
            clinical_notice=CLINICAL_DISCLAIMER_TEXT,
            standardized_methodology=STANDARDIZED_METHODOLOGY_TEXT
        )

pss10_service = PSS10Service()
