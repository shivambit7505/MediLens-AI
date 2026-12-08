import os
import json
import logging
import re
import httpx
from typing import Dict, Any, List, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

class ClinicalConcordanceService:
    """
    Evidence-grounded 2nd Doctor Opinion & Diagnostic Concordance Evaluator.
    Cross-checks whether observed laboratory biomarkers substantiate the doctor's stated diagnosis,
    audits prescribed medications for clinical appropriateness, and determines whether
    a second specialist opinion is warranted.
    """

    def __init__(self):
        self.api_key = settings.OPENAI_API_KEY
        self.model = settings.LLM_MODEL.strip() if settings.LLM_MODEL else "gpt-4o-mini"

    def evaluate_second_opinion(
        self,
        doctor_diagnosis: str,
        lab_biomarkers: List[Dict[str, Any]],
        prescribed_medications: List[Dict[str, Any]],
        patient_symptoms: Optional[List[str]] = None,
        patient_age: Optional[str] = "Adult",
        patient_gender: Optional[str] = "Unknown"
    ) -> Dict[str, Any]:
        """
        Executes cross-validation between laboratory findings, doctor diagnosis, and prescribed drugs.
        """
        # Format clinical data into clean strings
        biomarker_str = ""
        for b in lab_biomarkers:
            name = b.get("test_name") or b.get("canonical_name") or b.get("extracted_name") or "Unknown Test"
            val = b.get("observed_value") or b.get("observed_value_raw") or str(b.get("normalized_value_numeric") or "")
            unit = b.get("unit") or b.get("extracted_unit") or b.get("normalized_unit") or ""
            ref = b.get("reference_interval") or b.get("reference_interval_raw") or "Standard"
            status = b.get("status") or "UNKNOWN"
            biomarker_str += f"- {name}: {val} {unit} [Ref: {ref}] (Status: {status})\n"

        med_str = ""
        for m in prescribed_medications:
            drug = m.get("drug_name") or "Medicine"
            dose = m.get("dosage") or ""
            freq = m.get("frequency") or ""
            instr = m.get("instructions") or ""
            med_str += f"- {drug} {dose} {freq} ({instr})\n"

        symptoms_str = ", ".join(patient_symptoms) if patient_symptoms else "Not specified"

        system_prompt = (
            "You are MediLens Second Doctor Opinion AI, an elite clinical decision support and medical diagnostic concordance engine.\n"
            "A patient has consulted Doctor A, received a diagnosed illness/condition, and was prescribed medications.\n"
            "The patient is seeking an objective, evidence-based Second Opinion to verify if their actual laboratory test reports "
            "align with Doctor A's diagnosis and prescribed treatment, saving them time, money, and preventing medical misdiagnosis.\n\n"
            "CRITICAL MEDICAL INVARIANTS:\n"
            "1. Ground all analysis strictly on clinical laboratory evidence (ICMR, Mayo Clinic, Harrison's Principles, ADA, WHO guidelines).\n"
            "2. Concordance Status must be:\n"
            "   - 'MATCH' (High Agreement, 80-100%): Lab findings biologically corroborate the diagnosed illness.\n"
            "   - 'PARTIAL_MATCH' (Moderate Agreement, 50-79%): Some support exists, but key tests are borderline, ambiguous, or missing.\n"
            "   - 'DISCREPANCY' (Low Agreement, 0-49%): Lab tests do NOT substantiate the diagnosed condition or point towards a different pathology.\n"
            "3. Audit every prescribed medication for appropriateness against observed lab values:\n"
            "   - Mark 'SAFE_APPROPRIATE', 'CAUTION_BORDERLINE', 'CONTRAINDICATED' (e.g. Nephrotoxic drugs when Creatinine is high, NSAIDs with low platelets, Metformin with severe renal impairment), or 'POTENTIALLY_UNNECESSARY' (e.g. strong antibiotics without bacterial evidence).\n"
            "4. Provide a warm, clear, compassionate explanation entirely in English.\n"
            "5. Provide concrete questions the patient should ask their doctor during a consultation.\n\n"
            "Return strictly valid JSON with this exact schema:\n"
            "{\n"
            '  "concordance_score": number (0 to 100),\n'
            '  "status": "MATCH" | "PARTIAL_MATCH" | "DISCREPANCY",\n'
            '  "verdict_headline": string (e.g. "Reports Corroborate Doctor\'s Diagnosis" or "Significant Discrepancy Detected — Second Opinion Strongly Advised"),\n'
            '  "explanation_english": string (Detailed 3-4 sentence clinical explanation in clear English),\n'
            '  "diagnosis_analysis": {\n'
            '    "stated_diagnosis": string,\n'
            '    "is_supported": boolean,\n'
            '    "supporting_evidence": [string],\n'
            '    "contradictory_evidence": [string],\n'
            '    "differential_diagnoses_to_consider": [string]\n'
            "  },\n"
            '  "medication_evaluations": [\n'
            "    {\n"
            '      "drug_name": string,\n'
            '      "suitability": "SAFE_APPROPRIATE" | "CAUTION_BORDERLINE" | "CONTRAINDICATED" | "POTENTIALLY_UNNECESSARY",\n'
            '      "clinical_rationale": string,\n'
            '      "patient_guidance_english": string (Clear patient guidance in English)\n'
            "    }\n"
            "  ],\n"
            '  "recommended_specialty": string (e.g. "Endocrinologist", "Cardiologist", "Nephrologist", "Gastroenterologist", "Infectious Disease Specialist", "General Physician"),\n'
            '  "urgency_level": "ROUTINE" | "URGENT" | "EMERGENCY",\n'
            '  "questions_for_doctor": [string]\n'
            "}\n"
        )

        user_content = (
            f"Patient Age: {patient_age}, Gender: {patient_gender}\n"
            f"Patient Symptoms: {symptoms_str}\n\n"
            f"Doctor A Stated Diagnosis: {doctor_diagnosis}\n\n"
            f"Prescribed Medications:\n{med_str if med_str else 'None provided'}\n\n"
            f"Laboratory Biomarkers:\n{biomarker_str if biomarker_str else 'No biomarkers provided'}\n"
        )

        if self.api_key:
            url = "https://api.openai.com/v1/chat/completions"
            headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
            payload = {
                "model": self.model,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "Respond only in clear, professional English. Return only valid JSON. "
                            "Do not identify or discuss the model, vendor, or API provider."
                        ),
                    },
                    {"role": "user", "content": f"{system_prompt}\n\nPatient Case Data:\n{user_content}"},
                ],
                "temperature": 0.1,
                "max_tokens": 2048,
                "response_format": {"type": "json_object"},
            }
            try:
                with httpx.Client(timeout=35.0) as client:
                    resp = client.post(url, headers=headers, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        choices = data.get("choices", [])
                        if choices:
                            text = choices[0].get("message", {}).get("content", "").strip()
                            if text:
                                return self._parse_json_response(text, doctor_diagnosis)
                    logger.warning(
                        f"Concordance API error: HTTP {resp.status_code} - {resp.text[:150]}"
                    )
            except Exception as e:
                logger.warning(f"Concordance API call failed: {e}")

        # Rule-based fallback if LLM is unavailable
        return self._rule_based_fallback(doctor_diagnosis, lab_biomarkers, prescribed_medications)

    def _parse_json_response(self, text: str, stated_diagnosis: str) -> Dict[str, Any]:
        try:
            clean = text.strip()
            if clean.startswith("```json"):
                clean = clean[7:]
            if clean.startswith("```"):
                clean = clean[3:]
            if clean.endswith("```"):
                clean = clean[:-3]
            clean = clean.strip()
            parsed = json.loads(clean)
            return self._sanitize_provider_references(parsed)
        except Exception as e:
            logger.error(f"Failed to parse JSON concordance response: {e}")
            return self._rule_based_fallback(stated_diagnosis, [], [])

    @staticmethod
    def _sanitize_provider_references(value: Any) -> Any:
        if isinstance(value, str):
            provider_reference = re.compile(
                r"\b(?:Google\s+)?Gemini(?:[-\s]+(?:\d+(?:\.\d+)*|Flash(?:-Lite)?|Lite|Pro|Ultra|Vision|API|AI)){0,4}\b",
                re.IGNORECASE,
            )
            return provider_reference.sub("AI service", value)
        if isinstance(value, dict):
            return {
                key: ClinicalConcordanceService._sanitize_provider_references(item)
                for key, item in value.items()
            }
        if isinstance(value, list):
            return [
                ClinicalConcordanceService._sanitize_provider_references(item)
                for item in value
            ]
        return value

    def _rule_based_fallback(
        self,
        doctor_diagnosis: str,
        biomarkers: List[Dict[str, Any]],
        medications: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        """
        Deterministic rule-based fallback evaluation when AI inference is unreachable.
        """
        diag_lower = (doctor_diagnosis or "").lower()
        has_abnormal = any((b.get("status") in ["HIGH", "CRITICAL", "LOW"]) for b in biomarkers)

        score = 75 if has_abnormal else 50
        status = "PARTIAL_MATCH" if has_abnormal else "DISCREPANCY"

        specialty = "General Physician"
        if "diabet" in diag_lower or "sugar" in diag_lower:
            specialty = "Endocrinologist"
        elif "heart" in diag_lower or "cardio" in diag_lower or "bp" in diag_lower:
            specialty = "Cardiologist"
        elif "kidney" in diag_lower or "renal" in diag_lower:
            specialty = "Nephrologist"
        elif "liver" in diag_lower or "jaundice" in diag_lower:
            specialty = "Gastroenterologist"
        elif "typhoid" in diag_lower or "dengue" in diag_lower or "fever" in diag_lower or "malaria" in diag_lower:
            specialty = "Infectious Disease Specialist"

        return {
            "concordance_score": score,
            "status": status,
            "verdict_headline": "Second Opinion Recommended",
            "explanation_english": f"Doctor stated {doctor_diagnosis}. A comprehensive specialist review is advised to corroborate test findings with prescribed therapies.",
            "diagnosis_analysis": {
                "stated_diagnosis": doctor_diagnosis,
                "is_supported": has_abnormal,
                "supporting_evidence": [b.get("test_name", "Test") for b in biomarkers if b.get("status") in ["HIGH", "LOW"]],
                "contradictory_evidence": [],
                "differential_diagnoses_to_consider": [f"Evaluation by {specialty}"]
            },
            "medication_evaluations": [
                {
                    "drug_name": m.get("drug_name", "Prescribed Medicine"),
                    "suitability": "CAUTION_BORDERLINE",
                    "clinical_rationale": "Verify dosage with consulting clinician against current renal and hepatic functions.",
                    "patient_guidance_english": "Confirm the dose with the doctor before taking this medicine."
                } for m in medications
            ],
            "recommended_specialty": specialty,
            "urgency_level": "ROUTINE",
            "questions_for_doctor": [
                "Do my laboratory results confirm this diagnosis?",
                "Could these medications cause side effects affecting my kidneys or liver?",
                "Do I need any additional tests?"
            ]
        }
