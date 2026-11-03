package com.medilens.service;

import com.medilens.dto.provider.CareNavigationResponseDto;
import com.medilens.dto.provider.ProviderSearchResponseDto;
import com.medilens.exception.ResourceNotFoundException;
import com.medilens.model.Biomarker;
import com.medilens.model.Measurement;
import com.medilens.model.MeasurementStatus;
import com.medilens.model.Report;
import com.medilens.model.ReportStatus;
import com.medilens.repository.MeasurementRepository;
import com.medilens.repository.ReportRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DoctorFinderServiceTest {

    @Mock
    private ReportRepository reportRepository;

    @Mock
    private MeasurementRepository measurementRepository;

    @Mock
    private ProviderDirectoryClient providerDirectoryClient;

    @InjectMocks
    private DoctorFinderService doctorFinderService;

    @Test
    @DisplayName("Does not invent specialty suggestions when the user has no completed report")
    void testCareNavigationWithoutCompletedReport() {
        UUID userId = UUID.randomUUID();
        when(reportRepository.findFirstByUserIdAndStatusOrderByCreatedAtDesc(userId, ReportStatus.COMPLETED))
                .thenReturn(Optional.empty());
        when(providerDirectoryClient.isAvailable()).thenReturn(false);

        CareNavigationResponseDto response = doctorFinderService.getCareNavigationForUser(userId, null);

        assertThat(response.getRecommendations()).isEmpty();
        assertThat(response.isProviderDirectoryAvailable()).isFalse();
        assertThat(response.isAppointmentBookingAvailable()).isFalse();
        verifyNoInteractions(measurementRepository);
    }

    @Test
    @DisplayName("Suggests specialty guidance only for out-of-range measurements in the selected report")
    void testRecommendationsUseSelectedCompletedReportAndCautiousLanguage() {
        UUID userId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        Report report = report(ReportStatus.COMPLETED);
        report.setId(reportId);
        Measurement measurement = new Measurement();
        measurement.setStatus(MeasurementStatus.HIGH);
        measurement.setExtractedName("Glucose");
        measurement.setNormalizedUnit("mg/dL");
        measurement.setNormalizedValueNumeric(new java.math.BigDecimal("145"));
        Biomarker biomarker = new Biomarker();
        biomarker.setCanonicalName("Glucose");
        biomarker.setCategory("Metabolic");
        measurement.setBiomarker(biomarker);

        when(reportRepository.findByIdAndUserId(reportId, userId)).thenReturn(Optional.of(report));
        when(measurementRepository.findByReportIdAndUserId(reportId, userId)).thenReturn(List.of(measurement));
        when(providerDirectoryClient.isAvailable()).thenReturn(false);

        CareNavigationResponseDto response = doctorFinderService.getCareNavigationForUser(userId, reportId);

        assertThat(response.getRecommendations()).hasSize(1);
        assertThat(response.getRecommendations().get(0).getSpecialty()).isEqualTo("Endocrinology");
        assertThat(response.getRecommendations().get(0).getClinicalReason())
                .contains("does not establish a diagnosis")
                .doesNotContain("diabetes progression");
        assertThat(response.getRecommendations().get(0).getTriggeringBiomarkers())
                .anySatisfy(value -> assertThat(value).contains("Glucose", "145.00", "HIGH"));
        verify(measurementRepository).findByReportIdAndUserId(reportId, userId);
    }

    @Test
    @DisplayName("Does not disclose whether a report exists for another user")
    void testSelectedReportMustBelongToUser() {
        UUID userId = UUID.randomUUID();
        UUID reportId = UUID.randomUUID();
        when(reportRepository.findByIdAndUserId(reportId, userId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> doctorFinderService.getCareNavigationForUser(userId, reportId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Report not found");
        verifyNoInteractions(measurementRepository, providerDirectoryClient);
    }

    @Test
    @DisplayName("Returns a truthful unavailable state instead of provider or slot placeholders")
    void testProviderSearchUnavailable() {
        when(providerDirectoryClient.isAvailable()).thenReturn(false);

        ProviderSearchResponseDto response =
                doctorFinderService.searchProviders("Cardiology", "Springfield", false);

        assertThat(response.isAvailable()).isFalse();
        assertThat(response.getProviders()).isEmpty();
        assertThat(response.getMessage()).contains("not configured");
        verify(providerDirectoryClient, never()).search(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyBoolean());
    }

    @Test
    @DisplayName("Uses the configured directory client for city and specialty search")
    void testProviderSearchUsesIntegrationBoundary() {
        when(providerDirectoryClient.isAvailable()).thenReturn(true);
        when(providerDirectoryClient.search("Cardiology", "Boston", true)).thenReturn(List.of());

        ProviderSearchResponseDto response =
                doctorFinderService.searchProviders("Cardiology", "Boston", true);

        assertThat(response.isAvailable()).isTrue();
        assertThat(response.getProviders()).isEmpty();
        verify(providerDirectoryClient).search("Cardiology", "Boston", true);
    }

    private Report report(ReportStatus status) {
        Report report = new Report();
        report.setId(UUID.randomUUID());
        report.setStatus(status);
        return report;
    }
}
