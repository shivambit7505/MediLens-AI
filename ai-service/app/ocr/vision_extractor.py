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
    Multimodal document extractor powered by OpenAI vision.
    Extracts text, doctor diagnosis, prescribed medicines, and lab biomarkers
    from handwritten doctor prescription slips, clinical consultation notes,
    and mobile photos of laboratory diagnostic reports.
    """

    def __init__(self):
        self.api_key = settings.OPENAI_API_KEY
        self.model = settings.LLM_MODEL.strip() if settings.LLM_MODEL else "gpt-4o-mini"

    def extract_from_image_bytes(
        self,
        image_bytes: bytes,
        mime_type: str = "image/jpeg"
    ) -> Dict[str, Any]:
        """
        Extract structured clinical information from image bytes using OpenAI vision.
        """
        if not self.api_key:
            logger.warning("OpenAI API key not configured. Returning fallback extraction.")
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
            '  "clinical_summary": string (Concise 2-sentence summary in English of what the document contains)\n'
            "}\n"
        )

        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "system",
                    "content": "Respond only in clear, professional English. Return only valid JSON.",
                },
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": system_prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type};base64,{b64_data}",
                                "detail": "high",
                            },
                        },
                    ],
                },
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
                            return self._parse_json_response(text)
                logger.warning(
                    f"Vision API error: HTTP {resp.status_code} - {resp.text[:150]}"
                )
        except Exception as e:
            logger.warning(f"Vision API call failed: {e}")

        return self._build_empty_fallback("Vision model inference unavailable")

    def extract_from_file_path(self, file_path: str) -> Dict[str, Any]:
        """
        Reads a local image or PDF file and extracts information via OpenAI vision.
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
