import pytest
from app.services.pss10_service import (
    pss10_service,
    PSS10CalculateRequest,
    PSS10AnswerInput,
    PSS10_QUESTIONS
)

def test_pss10_questions_count_and_reversals():
    questions = pss10_service.get_questions()
    assert len(questions) == 10
    
    # Check that Q4, Q5, Q7, and Q8 are reverse-scored
    reversed_numbers = [q["number"] for q in questions if q["is_reversed"]]
    assert sorted(reversed_numbers) == [4, 5, 7, 8]

def test_pss10_example_score_32_yields_80():
    """
    Test user example:
    PSS-10 raw score = 32
    Normalized SVI_stress = (32 / 40) * 100 = 80.0
    """
    # Create an answer set that evaluates to 32:
    # 6 normal items: Q1=3, Q2=3, Q3=3, Q6=3, Q9=3, Q10=3 -> sum = 18
    # 4 reversed items: Q4=0 (calc=4), Q5=0 (calc=4), Q7=1 (calc=3), Q8=1 (calc=3) -> sum = 14
    # Total sum = 18 + 14 = 32
    answers = [
        PSS10AnswerInput(question_id="PSS_Q1", score=3),
        PSS10AnswerInput(question_id="PSS_Q2", score=3),
        PSS10AnswerInput(question_id="PSS_Q3", score=3),
        PSS10AnswerInput(question_id="PSS_Q4", score=0), # 4 - 0 = 4
        PSS10AnswerInput(question_id="PSS_Q5", score=0), # 4 - 0 = 4
        PSS10AnswerInput(question_id="PSS_Q6", score=3),
        PSS10AnswerInput(question_id="PSS_Q7", score=1), # 4 - 1 = 3
        PSS10AnswerInput(question_id="PSS_Q8", score=1), # 4 - 1 = 3
        PSS10AnswerInput(question_id="PSS_Q9", score=3),
        PSS10AnswerInput(question_id="PSS_Q10", score=3),
    ]

    req = PSS10CalculateRequest(answers=answers)
    res = pss10_service.calculate_score(req)

    assert res.raw_pss10_score == 32
    assert res.svi_stress_score == 80.0
    assert res.stress_tier == "HIGH"
    assert res.is_diagnostic is False
    assert "PSS-10-derived Stress Vulnerability Score" in res.metric_label
    assert "standardized perceived-stress assessment" in res.standardized_methodology

def test_pss10_reverse_scoring_arithmetic():
    """
    Verify exact reverse scoring for Q4, Q5, Q7, Q8:
    Score 4 becomes 0, Score 0 becomes 4, Score 3 becomes 1, Score 2 becomes 2.
    """
    answers = [
        PSS10AnswerInput(question_id="PSS_Q1", score=0), # direct: 0
        PSS10AnswerInput(question_id="PSS_Q2", score=0), # direct: 0
        PSS10AnswerInput(question_id="PSS_Q3", score=0), # direct: 0
        PSS10AnswerInput(question_id="PSS_Q4", score=4), # reversed: 4 - 4 = 0
        PSS10AnswerInput(question_id="PSS_Q5", score=4), # reversed: 4 - 4 = 0
        PSS10AnswerInput(question_id="PSS_Q6", score=0), # direct: 0
        PSS10AnswerInput(question_id="PSS_Q7", score=4), # reversed: 4 - 4 = 0
        PSS10AnswerInput(question_id="PSS_Q8", score=4), # reversed: 4 - 4 = 0
        PSS10AnswerInput(question_id="PSS_Q9", score=0), # direct: 0
        PSS10AnswerInput(question_id="PSS_Q10", score=0), # direct: 0
    ]

    req = PSS10CalculateRequest(answers=answers)
    res = pss10_service.calculate_score(req)

    assert res.raw_pss10_score == 0
    assert res.svi_stress_score == 0.0
    assert res.stress_tier == "LOW"
