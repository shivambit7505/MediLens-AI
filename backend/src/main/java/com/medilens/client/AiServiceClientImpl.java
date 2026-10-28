package com.medilens.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class AiServiceClientImpl implements AiServiceClient {

    private static final Logger logger = LoggerFactory.getLogger(AiServiceClientImpl.class);

    private final RestClient restClient;
    private final String internalApiKey;

    public AiServiceClientImpl(
            @Value("${medilens.ai-service.url:http://localhost:8000}") String aiServiceUrl,
            @Value("${medilens.ai-service.api-key:internal_pre_shared_key_between_backend_and_ai_service}") String internalApiKey,
            RestClient.Builder restClientBuilder
    ) {
        this.internalApiKey = internalApiKey;
        this.restClient = restClientBuilder
                .baseUrl(aiServiceUrl)
                .defaultHeader("X-Internal-API-Key", internalApiKey)
                .build();
    }

    @Override
    public AiOcrResponse processOcrPage(String storagePath, int pageNumber) {
        logger.info("Calling AI Service OCR for page {} at {}", pageNumber, storagePath);
        return restClient.post()
                .uri("/internal/v1/ocr/process")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new AiOcrRequest(storagePath, pageNumber))
                .retrieve()
                .body(AiOcrResponse.class);
    }

    @Override
    public AiExtractionResponse extractAndValidateBiomarkers(String rawOcrText, double patientAgeYears, String patientGender) {
        logger.info("Calling AI Service biomarker extraction for {} chars of OCR text", rawOcrText.length());
        return restClient.post()
                .uri("/internal/v1/biomarkers/extract-and-validate")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new AiExtractionRequest(rawOcrText, patientAgeYears, patientGender))
                .retrieve()
                .body(AiExtractionResponse.class);
    }

    @Override
    public AiRagResponse generateReportExplanation(AiRagRequest request) {
        logger.info("Calling AI Service RAG explanation for report {}", request.reportId());
        return restClient.post()
                .uri("/internal/v1/rag/explain-report")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AiRagResponse.class);
    }

    @Override
    public AiChatResponse chat(AiChatRequest request) {
        logger.info("Calling AI Service RAG conversational chat for query: {}", request.getQuery());
        return restClient.post()
                .uri("/internal/v1/rag/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(request)
                .retrieve()
                .body(AiChatResponse.class);
    }

    @Override
    @SuppressWarnings("unchecked")
    public java.util.Map<String, Object> extractVisionPrescription(String storagePath, String imageBase64, String mimeType) {
        logger.info("Calling AI Service Vision Extraction for prescription/report");
        java.util.Map<String, Object> payload = new java.util.HashMap<>();
        if (storagePath != null) payload.put("storage_path", storagePath);
        if (imageBase64 != null) payload.put("image_base64", imageBase64);
        if (mimeType != null) payload.put("mime_type", mimeType);

        try {
            return restClient.post()
                    .uri("/internal/v1/second-opinion/vision-extract")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(java.util.Map.class);
        } catch (Exception e) {
            logger.error("Failed to call AI Service vision extraction: {}", e.getMessage());
            java.util.Map<String, Object> fallback = new java.util.HashMap<>();
            fallback.put("extraction_status", "FAILED");
            fallback.put("reason", e.getMessage());
            return fallback;
        }
    }

    @Override
    @SuppressWarnings("unchecked")
    public java.util.Map<String, Object> evaluateSecondOpinion(java.util.Map<String, Object> requestPayload) {
        logger.info("Calling AI Service Second Opinion concordance evaluation");
        try {
            return restClient.post()
                    .uri("/internal/v1/second-opinion/evaluate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestPayload)
                    .retrieve()
                    .body(java.util.Map.class);
        } catch (Exception e) {
            logger.error("Failed to evaluate second opinion concordance: {}", e.getMessage());
            java.util.Map<String, Object> fallback = new java.util.HashMap<>();
            fallback.put("concordance_score", 50);
            fallback.put("status", "PARTIAL_MATCH");
            fallback.put("verdict_headline", "Second Opinion Evaluation Inconclusive");
            fallback.put("verdict_headline_hi", "Jaanch pura hone me samasya aayi, doctor se seedhe milein");
            fallback.put("explanation_hinglish", "Network ya service issue ki wajah se poori jaanch nahi ho saki. Kripya nikat-tam specialist doctor se milein.");
            fallback.put("explanation_english", "Automated second opinion service timed out. Please consult a qualified specialist.");
            fallback.put("recommended_specialty", "General Physician");
            fallback.put("urgency_level", "ROUTINE");
            return fallback;
        }
    }
}
