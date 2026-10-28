package com.medilens.dto.secondopinion;

import com.medilens.dto.provider.ProviderDto;
import java.util.List;
import java.util.Map;

public record SecondOpinionResponseDto(
        int concordanceScore,
        String status, // "MATCH", "PARTIAL_MATCH", "DISCREPANCY"
        String verdictHeadline,
        String verdictHeadlineHi,
        String explanationHinglish,
        String explanationEnglish,
        Map<String, Object> diagnosisAnalysis,
        List<Map<String, Object>> medicationEvaluations,
        String recommendedSpecialty,
        String urgencyLevel,
        List<String> questionsForDoctor,
        List<ProviderDto> recommendedSpecialists,
        Map<String, Object> visionExtractedData,
        String disclaimer
) {}
