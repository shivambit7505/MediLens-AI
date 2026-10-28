import os
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel, Field
from app.core.security import verify_internal_api_key
from app.ocr.vision_extractor import MultimodalVisionExtractor
from app.rag.concordance_service import ClinicalConcordanceService

router = APIRouter(
    prefix="/internal/v1/second-opinion",
    tags=["Second Opinion & Concordance"],
    dependencies=[Depends(verify_internal_api_key)],
)

vision_extractor = MultimodalVisionExtractor()
concordance_service = ClinicalConcordanceService()


class VisionExtractRequest(BaseModel):
    storage_path: Optional[str] = None
    image_base64: Optional[str] = None
    mime_type: Optional[str] = "image/jpeg"


class ConcordanceCheckRequest(BaseModel):
    doctor_diagnosis: str
    lab_biomarkers: List[Dict[str, Any]] = Field(default_factory=list)
    prescribed_medications: List[Dict[str, Any]] = Field(default_factory=list)
    patient_symptoms: Optional[List[str]] = Field(default_factory=list)
    patient_age: Optional[str] = "30"
    patient_gender: Optional[str] = "ALL"


@router.post("/vision-extract")
async def extract_prescription_or_report_vision(request: VisionExtractRequest):
    """
    Extracts structured clinical data, handwritten doctor prescription notes,
    stated illness, medicines, and biomarkers using Multimodal Gemini Vision.
    """
    if request.image_base64:
        import base64
        try:
            raw_bytes = base64.b64decode(request.image_base64)
            return vision_extractor.extract_from_image_bytes(raw_bytes, request.mime_type or "image/jpeg")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid base64 payload: {e}")

    if request.storage_path:
        target_path = request.storage_path
        resolved_path = None
        if os.path.exists(target_path):
            resolved_path = target_path
        else:
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            candidates = [
                os.path.abspath(target_path),
                os.path.join(os.getcwd(), target_path),
                os.path.join(base_dir, "backend", target_path),
                os.path.join(base_dir, target_path),
                os.path.join("/var/medilens/reports", os.path.basename(target_path)),
            ]
            for c in candidates:
                if os.path.exists(c):
                    resolved_path = c
                    break

        if not resolved_path:
            raise HTTPException(status_code=404, detail=f"Target file not found: {target_path}")

        return vision_extractor.extract_from_file_path(resolved_path)

    raise HTTPException(status_code=400, detail="Either storage_path or image_base64 must be provided")


@router.post("/evaluate")
async def evaluate_second_opinion_concordance(request: ConcordanceCheckRequest):
    """
    Cross-checks lab biomarkers against doctor's stated diagnosis and prescribed medications.
    Returns concordance score, status (MATCH / PARTIAL_MATCH / DISCREPANCY), safety checks,
    and specialist recommendations.
    """
    if not request.doctor_diagnosis:
        raise HTTPException(status_code=400, detail="doctor_diagnosis is required")

    return concordance_service.evaluate_second_opinion(
        doctor_diagnosis=request.doctor_diagnosis,
        lab_biomarkers=request.lab_biomarkers,
        prescribed_medications=request.prescribed_medications,
        patient_symptoms=request.patient_symptoms,
        patient_age=request.patient_age,
        patient_gender=request.patient_gender
    )
