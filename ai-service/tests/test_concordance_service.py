import json

from app.rag.concordance_service import ClinicalConcordanceService


def test_parse_json_response_removes_provider_references_recursively():
    response = json.dumps(
        {
            "verdict_headline": "Gemini 3.5 Flash found a discrepancy",
            "explanation_english": "Google Gemini AI reviewed these results.",
            "questions_for_doctor": ["Could Gemini API have missed a finding?"],
            "diagnosis_analysis": {
                "supporting_evidence": ["Gemini Vision extracted this value."]
            },
        }
    )

    result = ClinicalConcordanceService()._parse_json_response(
        response,
        "Type 2 diabetes",
    )

    rendered_result = json.dumps(result)
    assert "Gemini" not in rendered_result
    assert "AI service" in rendered_result
    assert result["diagnosis_analysis"]["supporting_evidence"] == [
        "AI service extracted this value."
    ]
