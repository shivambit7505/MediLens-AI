import os
import base64
import json
import logging
import httpx
from typing import Dict, Any, Optional, List
from app.core.config import settings

logger = logging.getLogger(__name__)

class MultimodalVisionExtractor:
    """
    Multimodal Vision extractor powered by Google Gemini Vision.
    Extracts text, doctor diagnosis, prescribed medicines, and lab biomarkers
    from handwritten doctor prescription slips, clinical consultation notes,
    and mobile photos of laboratory diagnostic reports.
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

    def extract_from_image_bytes(
        self,
        image_bytes: bytes,
        mime_type: str = "image/jpeg"
    ) -> Dict[str, Any]:
        """
        Extract structured clinical information from image bytes using Gemini Vision.
        """
        if not self.api_key:
            logger.warning("Gemini API key not configured. Returning fallback extraction.")
            return self._build_empty_fallback("API key not configured")

        b64_data = base64.b64encode(image_bytes).decode("utf-8")

        system_prompt = (
            "You are MediLens Vision AI, an expert clinical pathologist and medical document transcription specialist.\n"
            "You are inspecting an image of a medical document, which could be:\n"
            "1. A doctor's handwritten clinical prescription slip or consultation note.\n"
            "2. A printed or mobile photograph of a diagnostic laboratory test report.\n"
            "3. A hospital discharge summary or prescription voucher.\n\n"
            "Your non-negotiable instruction is to transcribe all text and extract structured clinical information with 100% fidelity.\n"
            "Never invent or hallucinate test names, values, or medicines not visible in the document.\n\n"
            "Extract strictly valid JSON with this exact schema:\n"
            "{\n"
            '  "document_type": "PRESCRIPTION" | "LAB_REPORT" | "DISCHARGE_SUMMARY" | "UNKNOWN",\n'
            '  "is_handwritten": true | false,\n'
            '  "patient_name": string | null,\n'
            '  "patient_age": string | null,\n'
            '  "patient_gender": string | null,\n'
            '  "doctor_name": string | null,\n'
            '  "clinic_or_hospital": string | null,\n'
            '  "document_date": string | null,\n'
            '  "doctor_diagnosis": string | null (The illness, disease, condition, or provisional diagnosis stated or written by doctor, e.g. "Typhoid", "Type 2 Diabetes", "Acute Bronchitis", "Hypertension", "Fatty Liver", "Dengue Fever"),\n'
            '  "chief_complaints_and_symptoms": [string],\n'
            '  "prescribed_medications": [\n'
            "    {\n"
            '      "drug_name": string,\n'
            '      "dosage": string | null,\n'
            '      "frequency": string | null (e.g. "OD", "BD", "TDS", "Once daily", "Twice daily"),\n'
            '      "duration": string | null,\n'
            '      "instructions": string | null (e.g. "After meals", "Before food")\n'
            "    }\n"
            "  ],\n"
            '  "lab_biomarkers": [\n'
            "    {\n"
            '      "test_name": string,\n'
            '      "observed_value": string,\n'
            '      "unit": string | null,\n'
            '      "reference_interval": string | null,\n'
            '      "status": "LOW" | "NORMAL" | "HIGH" | "CRITICAL" | "UNKNOWN"\n'
            "    }\n"
            "  ],\n"
            '  "clinical_summary": string (Concise 2-sentence summary in English and Hindi of what the document contains)\n'
            "}\n"
        )

        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": system_prompt},
                        {
                            "inlineData": {
                                "mimeType": mime_type,
                                "data": b64_data
                            }
                        }
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": 2048,
                "responseMimeType": "application/json"
            }
        }

        # Try models in priority order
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
                                return self._parse_json_response(text)
                    elif resp.status_code == 404:
                        continue
                    else:
                        logger.warning(f"Vision API error on model {model}: HTTP {resp.status_code} - {resp.text[:150]}")
            except Exception as e:
                logger.warning(f"Vision API call failed for {model}: {e}")
                continue

        return self._build_empty_fallback("Vision model inference unavailable")

    def extract_from_file_path(self, file_path: str) -> Dict[str, Any]:
        """
        Reads local image/PDF file and extracts information via Gemini Vision.
        """
        if not os.path.exists(file_path):
            return self._build_empty_fallback(f"File not found: {file_path}")

        ext = os.path.splitext(file_path)[1].lower()
        mime_map = {
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".webp": "image/webp",
            ".pdf": "application/pdf"
        }
        mime_type = mime_map.get(ext, "image/jpeg")

        try:
            with open(file_path, "rb") as f:
                image_bytes = f.read()
            return self.extract_from_image_bytes(image_bytes, mime_type)
        except Exception as e:
            logger.error(f"Failed to read file for vision extraction: {e}")
            return self._build_empty_fallback(str(e))

    def _parse_json_response(self, text: str) -> Dict[str, Any]:
        try:
            # Strip markdown json codeblocks if any
            clean = text.strip()
            if clean.startswith("```json"):
                clean = clean[7:]
            if clean.startswith("```"):
                clean = clean[3:]
            if clean.endswith("```"):
                clean = clean[:-3]
            clean = clean.strip()
            parsed = json.loads(clean)
            parsed["extraction_status"] = "SUCCESS"
            return parsed
        except Exception as e:
            logger.error(f"Failed to parse JSON from vision response: {e}. Raw text: {text[:200]}")
            return {
                "extraction_status": "PARTIAL",
                "document_type": "UNKNOWN",
                "is_handwritten": False,
                "raw_text": text,
                "prescribed_medications": [],
                "lab_biomarkers": []
            }

    def _build_empty_fallback(self, reason: str) -> Dict[str, Any]:
        return {
            "extraction_status": "FAILED",
            "reason": reason,
            "document_type": "UNKNOWN",
            "is_handwritten": False,
            "doctor_diagnosis": None,
            "prescribed_medications": [],
            "lab_biomarkers": [],
            "chief_complaints_and_symptoms": [],
            "clinical_summary": "Document processing could not extract clinical values."
        }
