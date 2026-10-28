import os
import json
import logging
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
        self.api_key = settings.GEMINI_API_KEY
        self.model_candidates = [
            settings.LLM_MODEL.strip() if settings.LLM_MODEL else "gemini-3.5-flash-lite",
            "gemini-3.5-flash-lite",
            "gemini-3.8-flash",
            "gemini-flash-latest"
        ]

    def _get_active_model_url(self, model_name: str) -> str:
        clean_model = model_name.strip()
        if not clean_model.startswith("models/"):
            clean_model = f"models/{clean_model}"
        return f"https://generativelanguage.googleapis.com/v1beta/{clean_model}:generateContent?key={self.api_key}"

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
            "4. Provide a warm, clear, compassionate explanation in Hinglish/Hindi so the patient easily understands.\n"
            "5. Provide concrete questions the patient should ask their doctor during a consultation.\n\n"
            "Return strictly valid JSON with this exact schema:\n"
            "{\n"
            '  "concordance_score": number (0 to 100),\n'
            '  "status": "MATCH" | "PARTIAL_MATCH" | "DISCREPANCY",\n'
            '  "verdict_headline": string (e.g. "Reports Corroborate Doctor\'s Diagnosis" or "Significant Discrepancy Detected — Second Opinion Strongly Advised"),\n'
            '  "verdict_headline_hi": string (Hindi/Hinglish headline, e.g. "Report doctor ki batayi bimari se match nahi kar rahi hai"),\n'
            '  "explanation_hinglish": string (Detailed 3-4 sentence explanation in conversational Hinglish/Hindi explaining what the lab tests actually show, whether the diagnosis is supported, and why),\n'
            '  "explanation_english": string (Clinical explanation in English),\n'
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
            '      "patient_guidance_hinglish": string\n'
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

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": f"{system_prompt}\n\nPatient Case Data:\n{user_content}"}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": 2048,
                "responseMimeType": "application/json"
            }
        }

        for model in self.model_candidates:
            url = self._get_active_model_url(model)
            try:
                with httpx.Client(timeout=35.0) as client:
                    resp = client.post(url, json=payload)
                    if resp.status_code == 200:
                        data = resp.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            if parts:
                                text = parts[0].get("text", "").strip()
                                return self._parse_json_response(text, doctor_diagnosis)
                    elif resp.status_code == 404:
                        continue
                    else:
                        logger.warning(f"Concordance API error on model {model}: HTTP {resp.status_code} - {resp.text[:150]}")
            except Exception as e:
                logger.warning(f"Concordance API call failed for {model}: {e}")
                continue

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
            return parsed
        except Exception as e:
            logger.error(f"Failed to parse JSON concordance response: {e}")
            return self._rule_based_fallback(stated_diagnosis, [], [])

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
            "verdict_headline_hi": "Reports aur doctor ki bimari me samanjaasya ki jaanch zaroori hai",
            "explanation_hinglish": f"Aapke doctor ne '{doctor_diagnosis}' bataya hai. Lab test values aur davaaiyon ke beech poore taale-mel ke liye certified specialist doctor se salaah lene ki sifarish ki jaati hai.",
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
                    "patient_guidance_hinglish": "Is davaai ki khuraak lene se pehle doctor se confirm karein."
                } for m in medications
            ],
            "recommended_specialty": specialty,
            "urgency_level": "ROUTINE",
            "questions_for_doctor": [
                "Kya meri reports is bimari ki 100% pushti karti hain?",
                "Kya in dawaaiyon ka meri kidney ya liver par koi side-effect ho sakta hai?",
                "Kya mujhe koi aur zaroori test karwane ki zaroorat hai?"
            ]
        }
