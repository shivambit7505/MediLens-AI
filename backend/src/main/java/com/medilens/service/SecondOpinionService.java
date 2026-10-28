package com.medilens.service;

import com.medilens.client.AiServiceClient;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.dto.secondopinion.SecondOpinionRequestDto;
import com.medilens.dto.secondopinion.SecondOpinionResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.*;

@Service
public class SecondOpinionService {

    private static final Logger logger = LoggerFactory.getLogger(SecondOpinionService.class);

    private final AiServiceClient aiServiceClient;
    private final DoctorFinderService doctorFinderService;

    public SecondOpinionService(AiServiceClient aiServiceClient, DoctorFinderService doctorFinderService) {
        this.aiServiceClient = aiServiceClient;
        this.doctorFinderService = doctorFinderService;
    }

    /**
     * Ingests a doctor's prescription (handwritten or photo) or a diagnostic test report,
     * uses Gemini Vision to transcribe all details, and immediately performs diagnostic concordance evaluation.
     */
    @SuppressWarnings("unchecked")
    public SecondOpinionResponseDto analyzeUploadedPrescription(
            MultipartFile file,
            String optionalDiagnosis,
            Double userLat,
            Double userLng
    ) throws IOException {
        logger.info("Processing prescription or report for second opinion, file name: {}", file.getOriginalFilename());

        byte[] bytes = file.getBytes();
        String base64Data = Base64.getEncoder().encodeToString(bytes);
        String contentType = file.getContentType() != null ? file.getContentType() : "image/jpeg";

        // Step 1: Multimodal Vision Extraction
        Map<String, Object> visionResult = aiServiceClient.extractVisionPrescription(null, base64Data, contentType);

        String detectedDiagnosis = (String) visionResult.get("doctor_diagnosis");
        if (optionalDiagnosis != null && !optionalDiagnosis.isBlank()) {
            detectedDiagnosis = optionalDiagnosis.trim();
        } else if (detectedDiagnosis == null || detectedDiagnosis.isBlank()) {
            detectedDiagnosis = "Provisional Health Consultation";
        }

        List<Map<String, Object>> detectedBiomarkers = (List<Map<String, Object>>) visionResult.getOrDefault("lab_biomarkers", Collections.emptyList());
        List<Map<String, Object>> detectedMeds = (List<Map<String, Object>>) visionResult.getOrDefault("prescribed_medications", Collections.emptyList());
        List<String> complaints = (List<String>) visionResult.getOrDefault("chief_complaints_and_symptoms", Collections.emptyList());

        // Step 2: Concordance Evaluation
        Map<String, Object> evalPayload = new HashMap<>();
        evalPayload.put("doctor_diagnosis", detectedDiagnosis);
        evalPayload.put("lab_biomarkers", detectedBiomarkers);
        evalPayload.put("prescribed_medications", detectedMeds);
        evalPayload.put("patient_symptoms", complaints);
        evalPayload.put("patient_age", visionResult.getOrDefault("patient_age", "Adult"));
        evalPayload.put("patient_gender", visionResult.getOrDefault("patient_gender", "ALL"));

        Map<String, Object> evalResult = aiServiceClient.evaluateSecondOpinion(evalPayload);

        // Step 3: Match Specialists
        String specialty = (String) evalResult.getOrDefault("recommended_specialty", "General Medicine");
        List<ProviderDto> specialists = getMatchingSpecialists(specialty, detectedDiagnosis);

        return buildResponse(evalResult, specialists, visionResult);
    }

    /**
     * Evaluates diagnostic concordance from direct user inputs (e.g. from existing reports or manual input).
     */
    public SecondOpinionResponseDto evaluateConcordance(SecondOpinionRequestDto request) {
        logger.info("Evaluating second opinion concordance for diagnosis: {}", request.doctorDiagnosis());

        Map<String, Object> evalPayload = new HashMap<>();
        evalPayload.put("doctor_diagnosis", request.doctorDiagnosis());
        evalPayload.put("lab_biomarkers", request.labBiomarkers() != null ? request.labBiomarkers() : Collections.emptyList());
        evalPayload.put("prescribed_medications", request.prescribedMedications() != null ? request.prescribedMedications() : Collections.emptyList());
        evalPayload.put("patient_symptoms", request.patientSymptoms() != null ? request.patientSymptoms() : Collections.emptyList());
        evalPayload.put("patient_age", request.patientAge() != null ? request.patientAge() : "Adult");
        evalPayload.put("patient_gender", request.patientGender() != null ? request.patientGender() : "ALL");

        Map<String, Object> evalResult = aiServiceClient.evaluateSecondOpinion(evalPayload);

        String specialty = (String) evalResult.getOrDefault("recommended_specialty", "General Medicine");
        List<ProviderDto> specialists = getMatchingSpecialists(specialty, request.doctorDiagnosis());

        return buildResponse(evalResult, specialists, Collections.emptyMap());
    }

    private List<ProviderDto> getMatchingSpecialists(String specialty, String diagnosis) {
        List<ProviderDto> providers = doctorFinderService.searchProviders(null, specialty, false);
        if (providers.isEmpty() && diagnosis != null) {
            providers = doctorFinderService.searchProviders(null, diagnosis, false);
        }
        if (providers.isEmpty()) {
            providers = doctorFinderService.searchProviders("doctor", null, false);
        }

        // Return top 5 specialists sorted by rating
        return providers.stream()
                .sorted(Comparator.comparingDouble(ProviderDto::getRating).reversed())
                .limit(5)
                .toList();
    }

    @SuppressWarnings("unchecked")
    private SecondOpinionResponseDto buildResponse(
            Map<String, Object> evalResult,
            List<ProviderDto> specialists,
            Map<String, Object> visionResult
    ) {
        Number scoreNum = (Number) evalResult.getOrDefault("concordance_score", 50);
        int score = scoreNum != null ? scoreNum.intValue() : 50;

        String status = (String) evalResult.getOrDefault("status", "PARTIAL_MATCH");
        String headline = (String) evalResult.getOrDefault("verdict_headline", "Second Opinion Evaluation");
        String headlineHi = (String) evalResult.getOrDefault("verdict_headline_hi", "Second Opinion Jaanch");
        String hinglish = (String) evalResult.getOrDefault("explanation_hinglish", "");
        String english = (String) evalResult.getOrDefault("explanation_english", "");

        Map<String, Object> diagAnalysis = (Map<String, Object>) evalResult.getOrDefault("diagnosis_analysis", Collections.emptyMap());
        List<Map<String, Object>> medEvals = (List<Map<String, Object>>) evalResult.getOrDefault("medication_evaluations", Collections.emptyList());
        String recSpecialty = (String) evalResult.getOrDefault("recommended_specialty", "General Physician");
        String urgency = (String) evalResult.getOrDefault("urgency_level", "ROUTINE");
        List<String> questions = (List<String>) evalResult.getOrDefault("questions_for_doctor", Collections.emptyList());

        String disclaimer = "LEGAL MEDICAL DISCLAIMER: MediLens Second Opinion AI provides clinical decision support, medical evidence cross-referencing, and educational routing. It does not replace a licensed medical practitioner. Always consult a verified doctor before starting, stopping, or altering any medication or medical treatment plan.";

        return new SecondOpinionResponseDto(
                score,
                status,
                headline,
                headlineHi,
                hinglish,
                english,
                diagAnalysis,
                medEvals,
                recSpecialty,
                urgency,
                questions,
                specialists,
                visionResult,
                disclaimer
        );
    }
}
