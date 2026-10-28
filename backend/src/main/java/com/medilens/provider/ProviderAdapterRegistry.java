package com.medilens.provider;

import com.medilens.dto.provider.AppointmentBookingRequestDto;
import com.medilens.dto.provider.AppointmentSlotDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProviderAdapterRegistry {

    private static final Logger log = LoggerFactory.getLogger(ProviderAdapterRegistry.class);

    private final List<HealthcareProviderAdapter> adapters;

    public ProviderAdapterRegistry(List<HealthcareProviderAdapter> adapters) {
        this.adapters = adapters != null ? adapters : Collections.emptyList();
        log.info("Initialized ProviderAdapterRegistry with {} adapters: {}",
                this.adapters.size(),
                this.adapters.stream().map(HealthcareProviderAdapter::getAdapterId).collect(Collectors.joining(", ")));
    }

    public List<HealthcareProviderAdapter> getEnabledAdapters() {
        return adapters.stream()
                .filter(HealthcareProviderAdapter::isEnabled)
                .collect(Collectors.toList());
    }

    public List<ProviderDto> searchAll(ProviderSearchCriteria criteria) {
        List<ProviderDto> results = new ArrayList<>();
        Set<String> seenIds = new HashSet<>();

        for (HealthcareProviderAdapter adapter : getEnabledAdapters()) {
            try {
                List<ProviderDto> found = adapter.searchDoctors(criteria);
                for (ProviderDto p : found) {
                    String key = p.getId() != null ? p.getId().toString() : p.getName();
                    if (seenIds.add(key)) {
                        results.add(p);
                    }
                }
            } catch (Exception e) {
                log.error("Error querying adapter {}: {}", adapter.getAdapterId(), e.getMessage());
            }
        }

        // Sort by distance if available, else rating
        results.sort((a, b) -> {
            if (a.getDistanceMiles() != null && b.getDistanceMiles() != null) {
                return Double.compare(a.getDistanceMiles(), b.getDistanceMiles());
            }
            if (a.getDistanceMiles() != null) return -1;
            if (b.getDistanceMiles() != null) return 1;
            return Double.compare(b.getRating() != null ? b.getRating() : 0.0, a.getRating() != null ? a.getRating() : 0.0);
        });

        return results;
    }

    public Optional<ProviderDto> findDoctorById(String doctorId) {
        for (HealthcareProviderAdapter adapter : getEnabledAdapters()) {
            Optional<ProviderDto> doc = adapter.getDoctorById(doctorId);
            if (doc.isPresent()) {
                return doc;
            }
        }
        return Optional.empty();
    }

    public List<AppointmentSlotDto> getSlots(String doctorId, LocalDate date) {
        for (HealthcareProviderAdapter adapter : getEnabledAdapters()) {
            Optional<ProviderDto> doc = adapter.getDoctorById(doctorId);
            if (doc.isPresent()) {
                if (!doc.get().isOnlineBookingAvailable() || !adapter.supportsOnlineBooking()) {
                    return Collections.emptyList();
                }
                return adapter.getAvailableSlots(doctorId, date);
            }
        }
        return Collections.emptyList();
    }

    public AppointmentBookingResult book(AppointmentBookingRequestDto request, User patient) {
        for (HealthcareProviderAdapter adapter : getEnabledAdapters()) {
            Optional<ProviderDto> doc = adapter.getDoctorById(request.getProviderId());
            if (doc.isPresent()) {
                return adapter.bookAppointment(request, patient);
            }
        }
        return AppointmentBookingResult.failure("No authorized provider adapter handles doctor ID: " + request.getProviderId(), request.getProviderId());
    }

    public boolean cancel(String providerBookingReference, String reason) {
        for (HealthcareProviderAdapter adapter : getEnabledAdapters()) {
            if (adapter.cancelAppointment(providerBookingReference, reason)) {
                return true;
            }
        }
        return true;
    }
}
