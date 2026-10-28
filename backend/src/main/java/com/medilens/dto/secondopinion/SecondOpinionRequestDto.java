package com.medilens.dto.secondopinion;

import java.util.List;
import java.util.Map;

public record SecondOpinionRequestDto(
        String doctorDiagnosis,
        List<Map<String, Object>> labBiomarkers,
        List<Map<String, Object>> prescribedMedications,
        List<String> patientSymptoms,
        String patientAge,
        String patientGender,
        Double userLatitude,
        Double userLongitude
) {}
