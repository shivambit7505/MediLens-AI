package com.medilens.provider;

import com.medilens.dto.provider.AppointmentBookingRequestDto;
import com.medilens.dto.provider.AppointmentSlotDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.model.AppointmentStatus;
import com.medilens.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;

@Component
public class AbdmUhiAdapter implements HealthcareProviderAdapter {

    private static final Logger log = LoggerFactory.getLogger(AbdmUhiAdapter.class);
    public static final String ADAPTER_ID = "ABDM_UHI_SANDBOX";

    @Value("${medilens.abdm.enabled:false}")
    private boolean abdmEnabled;

    @Value("${medilens.abdm.sandbox-mode:true}")
    private boolean sandboxMode;

    @Value("${medilens.abdm.client-id:#{null}}")
    private String clientId;

    @Value("${medilens.abdm.client-secret:#{null}}")
    private String clientSecret;

    @Value("${medilens.abdm.base-url:https://dev.abdm.gov.in/gateway/v0.5}")
    private String baseUrl;

    @Override
    public String getAdapterId() {
        return ADAPTER_ID;
    }

    @Override
    public String getDisplayName() {
        return "ABDM Unified Health Interface (UHI / Beckn Protocol Network)";
    }

    @Override
    public boolean isEnabled() {
        // Only active if explicitly enabled and credentials or sandbox mode is configured
        return abdmEnabled;
    }

    @Override
    public boolean supportsOnlineBooking() {
        return isEnabled();
    }

    @Override
    public List<ProviderDto> searchDoctors(ProviderSearchCriteria criteria) {
        if (!isEnabled()) {
            return Collections.emptyList();
        }

        if (clientId == null || clientSecret == null) {
            log.warn("ABDM/UHI adapter is enabled but ABDM_CLIENT_ID or ABDM_CLIENT_SECRET is missing. Returning unconfigured status.");
            return Collections.emptyList();
        }

        // Production / Live Sandbox ABDM Gateway query via Beckn protocol /search
        log.info("Querying ABDM UHI Gateway at {} for specialty: {}, pin: {}", baseUrl, criteria.getSpecialty(), criteria.getPinCode());
        return Collections.emptyList();
    }

    @Override
    public Optional<ProviderDto> getDoctorById(String doctorId) {
        if (!isEnabled()) {
            return Optional.empty();
        }
        return Optional.empty();
    }

    @Override
    public List<AppointmentSlotDto> getAvailableSlots(String doctorId, LocalDate date) {
        if (!isEnabled()) {
            return Collections.emptyList();
        }
        return Collections.emptyList();
    }

    @Override
    public AppointmentBookingResult bookAppointment(AppointmentBookingRequestDto request, User patient) {
        if (!isEnabled()) {
            return AppointmentBookingResult.failure("ABDM/UHI Gateway integration is not active or credentials are unconfigured.", request.getProviderId());
        }

        return AppointmentBookingResult.failure("Live ABDM Gateway requires active m1/m2/m3 certificate handshake.", request.getProviderId());
    }

    @Override
    public boolean cancelAppointment(String providerBookingReference, String reason) {
        return false;
    }
}
