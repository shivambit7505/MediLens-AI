package com.medilens.service;

import com.medilens.dto.provider.CareNavigationResponseDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.dto.provider.ProviderSearchResponseDto;
import com.medilens.dto.provider.SpecialtyRecommendationDto;
import com.medilens.exception.ResourceNotFoundException;
import com.medilens.model.Measurement;
import com.medilens.model.MeasurementStatus;
import com.medilens.model.Report;
import com.medilens.model.ReportStatus;
import com.medilens.repository.MeasurementRepository;
import com.medilens.repository.ReportRepository;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class DoctorFinderService {

    private static final String DIRECTORY_UNAVAILABLE_MESSAGE =
            "Live provider search is not configured. No provider listings or appointment slots are available.";
    private static final String DISCLAIMER =
            "Specialty suggestions are educational routing guidance based on report values flagged outside their reference range, not a diagnosis or treatment recommendation. They do not determine urgency. For urgent symptoms, use the separate triage guidance or seek emergency care.";

    private final ReportRepository reportRepository;
    private final MeasurementRepository measurementRepository;
    private final ProviderDirectoryClient providerDirectoryClient;

    public DoctorFinderService(
            ReportRepository reportRepository,
            MeasurementRepository measurementRepository,
            ProviderDirectoryClient providerDirectoryClient
    ) {
        this.reportRepository = reportRepository;
        this.measurementRepository = measurementRepository;
        this.providerDirectoryClient = providerDirectoryClient;
    }

    public CareNavigationResponseDto getCareNavigationForUser(UUID userId, UUID reportId) {
        List<SpecialtyRecommendationDto> recommendations = new ArrayList<>();

        if (userId != null) {
            Report report = reportId == null
                    ? latestCompletedReport(userId)
                    : reportRepository.findByIdAndUserId(reportId, userId)
                            .orElseThrow(() -> new ResourceNotFoundException("Report not found"));

            if (report != null && report.getStatus() == ReportStatus.COMPLETED) {
                List<Measurement> measurements = measurementRepository.findByReportIdAndUserId(report.getId(), userId);
                Map<String, List<Measurement>> abnormalBySpecialty = new TreeMap<>();

                for (Measurement measurement : measurements) {
                    if (measurement.getStatus() == MeasurementStatus.HIGH
                            || measurement.getStatus() == MeasurementStatus.LOW
                            || measurement.getStatus() == MeasurementStatus.CRITICAL) {
                        String category = measurement.getBiomarker() != null
                                ? measurement.getBiomarker().getCategory()
                                : "";
                        String biomarker = measurement.getBiomarker() != null
                                ? measurement.getBiomarker().getCanonicalName()
                                : measurement.getExtractedName();
                        String specialty = mapCategoryToSpecialty(category, biomarker);
                        abnormalBySpecialty.computeIfAbsent(specialty, ignored -> new ArrayList<>()).add(measurement);
                    }
                }

                abnormalBySpecialty.forEach((specialty, triggeringMeasurements) ->
                        recommendations.add(buildSpecialtyRecommendation(specialty, triggeringMeasurements)));
            }
        }

        boolean directoryAvailable = providerDirectoryClient.isAvailable();
        return new CareNavigationResponseDto(
                recommendations,
                directoryAvailable,
                false,
                directoryAvailable
                        ? "Provider listings are supplied by the configured directory."
                        : DIRECTORY_UNAVAILABLE_MESSAGE,
                DISCLAIMER
        );
    }

    public ProviderSearchResponseDto searchProviders(String specialty, String city, boolean telehealthOnly) {
        if (!providerDirectoryClient.isAvailable()) {
            return new ProviderSearchResponseDto(false, Collections.emptyList(), DIRECTORY_UNAVAILABLE_MESSAGE);
        }

        List<ProviderDto> providers = providerDirectoryClient.search(specialty, city, telehealthOnly);
        return new ProviderSearchResponseDto(
                true,
                providers,
                providers.isEmpty() ? "No providers were found for this specialty and city." : null
        );
    }

    private Report latestCompletedReport(UUID userId) {
        return reportRepository.findFirstByUserIdAndStatusOrderByCreatedAtDesc(userId, ReportStatus.COMPLETED)
                .orElse(null);
    }

    private String mapCategoryToSpecialty(String category, String biomarker) {
        String normalizedCategory = Objects.toString(category, "").toLowerCase(Locale.ROOT);
        String normalizedBiomarker = Objects.toString(biomarker, "").toLowerCase(Locale.ROOT);

        if (containsAny(normalizedBiomarker, "glucose", "a1c", "hba1c")
                || containsAny(normalizedCategory, "endocrine", "metabolic")) {
            return "Endocrinology";
        }
        if (containsAny(normalizedBiomarker, "creatinine", "potassium", "sodium", "bun", "egfr")
                || containsAny(normalizedCategory, "kidney", "renal", "electrolyte")) {
            return "Nephrology";
        }
        if (containsAny(normalizedBiomarker, "cholesterol", "lipid", "triglyceride", "troponin")
                || containsAny(normalizedCategory, "cardiac", "cardiovascular", "lipid")) {
            return "Cardiology";
        }
        if (containsAny(normalizedBiomarker, "hemoglobin", "platelet", "wbc", "rbc")
                || containsAny(normalizedCategory, "hematology", "blood count")) {
            return "Hematology";
        }
        return "Internal Medicine";
    }

    private boolean containsAny(String value, String... terms) {
        return Arrays.stream(terms).anyMatch(value::contains);
    }

    private SpecialtyRecommendationDto buildSpecialtyRecommendation(
            String specialty,
            List<Measurement> abnormalMeasurements
    ) {
        List<String> names = abnormalMeasurements.stream()
                .map(measurement -> {
                    String biomarkerName = measurement.getBiomarker() != null
                            ? measurement.getBiomarker().getCanonicalName()
                            : measurement.getExtractedName();
                    Double value = measurement.getNormalizedValueNumeric() != null
                            ? measurement.getNormalizedValueNumeric().doubleValue()
                            : measurement.getObservedValueNumeric() != null
                                    ? measurement.getObservedValueNumeric().doubleValue()
                                    : null;
                    String unit = measurement.getNormalizedUnit() != null
                            ? measurement.getNormalizedUnit()
                            : measurement.getExtractedUnit();
                    return String.format(
                            "%s (%s %s - %s)",
                            biomarkerName,
                            value != null ? String.format(Locale.ROOT, "%.2f", value) : "N/A",
                            unit != null ? unit : "",
                            measurement.getStatus()
                    );
                })
                .toList();

        String reason = "One or more values in this report were flagged outside the report's reference range. "
                + "A " + specialty + " clinician may help interpret them alongside your health history and symptoms; "
                + "this finding alone does not establish a diagnosis.";
        String questions = "Could you interpret these flagged results alongside my health history and symptoms? "
                + "Would any follow-up evaluation be appropriate?";

        return new SpecialtyRecommendationDto(specialty, reason, names, questions);
    }
}
