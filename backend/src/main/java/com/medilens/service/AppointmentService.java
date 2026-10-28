package com.medilens.service;

import com.medilens.dto.provider.AppointmentBookingRequestDto;
import com.medilens.dto.provider.AppointmentResponseDto;
import com.medilens.dto.provider.AppointmentSlotDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.model.Appointment;
import com.medilens.model.AppointmentStatus;
import com.medilens.model.ConsultationType;
import com.medilens.model.User;
import com.medilens.provider.AppointmentBookingResult;
import com.medilens.provider.ProviderAdapterRegistry;
import com.medilens.repository.AppointmentRepository;
import com.medilens.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class AppointmentService {

    private static final Logger log = LoggerFactory.getLogger(AppointmentService.class);

    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final ProviderAdapterRegistry providerAdapterRegistry;

    public AppointmentService(AppointmentRepository appointmentRepository,
                              UserRepository userRepository,
                              ProviderAdapterRegistry providerAdapterRegistry) {
        this.appointmentRepository = appointmentRepository;
        this.userRepository = userRepository;
        this.providerAdapterRegistry = providerAdapterRegistry;
    }

    public List<AppointmentSlotDto> getAvailableSlots(String providerId, LocalDate date) {
        if (providerId == null || providerId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Provider ID is required.");
        }
        return providerAdapterRegistry.getSlots(providerId, date);
    }

    @Transactional
    public AppointmentResponseDto bookAppointment(UUID patientId, AppointmentBookingRequestDto request) {
        if (patientId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User must be authenticated to book an appointment.");
        }

        User patient = userRepository.findById(patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient profile not found."));

        // Idempotency check to prevent duplicate double-booking
        if (request.getIdempotencyKey() != null && !request.getIdempotencyKey().isBlank()) {
            Optional<Appointment> existing = appointmentRepository.findByIdempotencyKey(request.getIdempotencyKey());
            if (existing.isPresent()) {
                log.info("Idempotent booking hit for key {}", request.getIdempotencyKey());
                return toResponseDto(existing.get());
            }
        }

        // Validate Doctor Existence and Capabilities
        ProviderDto doctor = providerAdapterRegistry.findDoctorById(request.getProviderId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Healthcare provider not found."));

        if (!doctor.isOnlineBookingAvailable()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Online booking is unavailable for " + doctor.getName() + " (" + doctor.getClinicName() + "). Please call the clinic directly at " + doctor.getPhone() + ".");
        }

        // Recheck time in future
        if (request.getSlotTime().isBefore(LocalDateTime.now().plusMinutes(15))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Appointment time must be in the future.");
        }

        // Invoke Authorized Provider Adapter
        AppointmentBookingResult bookingResult = providerAdapterRegistry.book(request, patient);
        if (!bookingResult.isSuccess()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, bookingResult.getMessage());
        }

        // Save Confirmed Appointment in Database
        Appointment appointment = new Appointment();
        appointment.setPatient(patient);
        appointment.setProviderId(doctor.getId() != null ? doctor.getId().toString() : request.getProviderId());
        appointment.setProviderName(doctor.getName());
        appointment.setProviderSpecialty(doctor.getSpecialty());
        appointment.setClinicName(doctor.getClinicName());
        appointment.setClinicAddress(doctor.getAddress() + ", " + doctor.getCity() + ", " + doctor.getState());
        appointment.setAppointmentDateTime(request.getSlotTime());
        
        ConsultationType cType = ConsultationType.IN_PERSON;
        if ("TELEHEALTH".equalsIgnoreCase(request.getConsultationType())) {
            cType = ConsultationType.TELEHEALTH;
        }
        appointment.setConsultationType(cType);

        if (doctor.getConsultationFee() != null) {
            appointment.setConsultationFee(BigDecimal.valueOf(doctor.getConsultationFee()));
        }
        appointment.setStatus(AppointmentStatus.CONFIRMED);
        appointment.setProviderBookingReference(bookingResult.getBookingReference());
        appointment.setDataSource(doctor.getDataSource());
        appointment.setPatientNotes(request.getPatientNotes());
        appointment.setIdempotencyKey(request.getIdempotencyKey());

        Appointment saved = appointmentRepository.save(appointment);
        log.info("Successfully booked appointment {} with reference {} for patient {}",
                saved.getId(), saved.getProviderBookingReference(), patient.getEmail());

        return toResponseDto(saved);
    }

    public List<AppointmentResponseDto> getMyAppointments(UUID patientId) {
        if (patientId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User must be authenticated.");
        }
        return appointmentRepository.findByPatientIdOrderByAppointmentDateTimeDesc(patientId)
                .stream()
                .map(this::toResponseDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public AppointmentResponseDto cancelAppointment(UUID appointmentId, UUID patientId, String reason) {
        Appointment appointment = appointmentRepository.findByIdAndPatientId(appointmentId, patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found or not owned by user."));

        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            return toResponseDto(appointment);
        }

        if (appointment.getAppointmentDateTime().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot cancel past appointments.");
        }

        // Delegate cancellation to provider adapter
        providerAdapterRegistry.cancel(appointment.getProviderBookingReference(), reason);

        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointment.setCancellationReason(reason != null && !reason.isBlank() ? reason : "Cancelled by patient");
        Appointment saved = appointmentRepository.save(appointment);

        log.info("Appointment {} (ref {}) cancelled by patient {}", appointmentId, appointment.getProviderBookingReference(), patientId);
        return toResponseDto(saved);
    }

    private AppointmentResponseDto toResponseDto(Appointment a) {
        AppointmentResponseDto dto = new AppointmentResponseDto();
        dto.setId(a.getId());
        dto.setProviderId(a.getProviderId());
        dto.setProviderName(a.getProviderName());
        dto.setProviderSpecialty(a.getProviderSpecialty());
        dto.setClinicName(a.getClinicName());
        dto.setClinicAddress(a.getClinicAddress());
        dto.setAppointmentDateTime(a.getAppointmentDateTime());
        dto.setConsultationType(a.getConsultationType() != null ? a.getConsultationType().name() : "IN_PERSON");
        dto.setConsultationFee(a.getConsultationFee());
        dto.setStatus(a.getStatus() != null ? a.getStatus().name() : "CONFIRMED");
        dto.setProviderBookingReference(a.getProviderBookingReference());
        dto.setDataSource(a.getDataSource());
        dto.setPatientNotes(a.getPatientNotes());
        dto.setCancellationReason(a.getCancellationReason());
        dto.setCreatedAt(a.getCreatedAt());
        dto.setCanCancel(a.getStatus() == AppointmentStatus.CONFIRMED && a.getAppointmentDateTime().isAfter(LocalDateTime.now().plusHours(1)));
        return dto;
    }
}
