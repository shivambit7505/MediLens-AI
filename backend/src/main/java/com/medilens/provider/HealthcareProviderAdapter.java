package com.medilens.provider;

import com.medilens.dto.provider.AppointmentBookingRequestDto;
import com.medilens.dto.provider.AppointmentSlotDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.model.User;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface HealthcareProviderAdapter {

    String getAdapterId();

    String getDisplayName();

    boolean isEnabled();

    boolean supportsOnlineBooking();

    List<ProviderDto> searchDoctors(ProviderSearchCriteria criteria);

    Optional<ProviderDto> getDoctorById(String doctorId);

    List<AppointmentSlotDto> getAvailableSlots(String doctorId, LocalDate date);

    AppointmentBookingResult bookAppointment(AppointmentBookingRequestDto request, User patient);

    boolean cancelAppointment(String providerBookingReference, String reason);
}
