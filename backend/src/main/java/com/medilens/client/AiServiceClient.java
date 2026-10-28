package com.medilens.client;

import java.util.Map;

public interface AiServiceClient {
    AiOcrResponse processOcrPage(String storagePath, int pageNumber);
    AiExtractionResponse extractAndValidateBiomarkers(String rawOcrText, double patientAgeYears, String patientGender);
    AiRagResponse generateReportExplanation(AiRagRequest request);
    AiChatResponse chat(AiChatRequest request);
    Map<String, Object> extractVisionPrescription(String storagePath, String imageBase64, String mimeType);
    Map<String, Object> evaluateSecondOpinion(Map<String, Object> requestPayload);
}
