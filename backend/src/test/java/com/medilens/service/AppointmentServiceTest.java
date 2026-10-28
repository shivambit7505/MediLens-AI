package com.medilens.service;

import com.medilens.dto.provider.AppointmentBookingRequestDto;
import com.medilens.dto.provider.AppointmentResponseDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.model.Appointment;
import com.medilens.model.AppointmentStatus;
import com.medilens.model.Role;
import com.medilens.model.User;
import com.medilens.provider.AppointmentBookingResult;
import com.medilens.provider.ProviderAdapterRegistry;
import com.medilens.repository.AppointmentRepository;
import com.medilens.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ProviderAdapterRegistry providerAdapterRegistry;

    @InjectMocks
    private AppointmentService appointmentService;

    private User samplePatient;
    private ProviderDto sampleDoctor;

    @BeforeEach
    void setUp() {
        samplePatient = new User();
        samplePatient.setId(UUID.randomUUID());
        samplePatient.setEmail("patient@medilens.com");
        samplePatient.setFirstName("Amit");
        samplePatient.setLastName("Sharma");
        samplePatient.setRole(Role.ROLE_PATIENT);

        sampleDoctor = new ProviderDto();
        sampleDoctor.setId(UUID.randomUUID());
        sampleDoctor.setName("Dr. Basant Kumar Gupta");
        sampleDoctor.setSpecialty("Cardiology");
        sampleDoctor.setClinicName("S.N. Medical College");
        sampleDoctor.setAddress("Moti Katra, M.G. Road");
        sampleDoctor.setCity("Agra");
        sampleDoctor.setState("UP");
        sampleDoctor.setOnlineBookingAvailable(true);
        sampleDoctor.setConsultationFee(800.0);
        sampleDoctor.setDataSource("ALL_INDIA_VERIFIED_DIRECTORY");
    }

    @Test
    @DisplayName("Should book confirmed appointment when provider adapter confirms")
    void testBookAppointmentSuccess() {
        UUID patientId = samplePatient.getId();
        AppointmentBookingRequestDto req = new AppointmentBookingRequestDto();
        req.setProviderId(sampleDoctor.getId().toString());
        req.setSlotTime(LocalDateTime.now().plusDays(1).withHour(10).withMinute(0));
        req.setConsultationType("IN_PERSON");
        req.setIdempotencyKey("idem-key-123");

        when(userRepository.findById(patientId)).thenReturn(Optional.of(samplePatient));
        when(providerAdapterRegistry.findDoctorById(sampleDoctor.getId().toString())).thenReturn(Optional.of(sampleDoctor));
        when(providerAdapterRegistry.book(eq(req), eq(samplePatient)))
                .thenReturn(AppointmentBookingResult.success("MED-AGR-849201", "Confirmed", sampleDoctor.getId().toString()));

        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> {
            Appointment a = inv.getArgument(0);
            a.setId(UUID.randomUUID());
            return a;
        });

        AppointmentResponseDto response = appointmentService.bookAppointment(patientId, req);
        assertThat(response).isNotNull();
        assertThat(response.getProviderBookingReference()).isEqualTo("MED-AGR-849201");
        assertThat(response.getStatus()).isEqualTo("CONFIRMED");
        assertThat(response.getProviderName()).isEqualTo("Dr. Basant Kumar Gupta");
        assertThat(response.getConsultationFee()).isEqualByComparingTo(BigDecimal.valueOf(800.0));
    }

    @Test
    @DisplayName("Should reject booking when doctor does not support online booking")
    void testBookAppointmentFailsWhenOnlineBookingDisabled() {
        sampleDoctor.setOnlineBookingAvailable(false);

        UUID patientId = samplePatient.getId();
        AppointmentBookingRequestDto req = new AppointmentBookingRequestDto();
        req.setProviderId(sampleDoctor.getId().toString());
        req.setSlotTime(LocalDateTime.now().plusDays(1));

        when(userRepository.findById(patientId)).thenReturn(Optional.of(samplePatient));
        when(providerAdapterRegistry.findDoctorById(sampleDoctor.getId().toString())).thenReturn(Optional.of(sampleDoctor));

        assertThatThrownBy(() -> appointmentService.bookAppointment(patientId, req))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Online booking is unavailable");
    }

    @Test
    @DisplayName("Should cancel confirmed appointment and notify provider adapter")
    void testCancelAppointment() {
        UUID appointmentId = UUID.randomUUID();
        UUID patientId = samplePatient.getId();

        Appointment appt = new Appointment();
        appt.setId(appointmentId);
        appt.setPatient(samplePatient);
        appt.setProviderId(sampleDoctor.getId().toString());
        appt.setProviderName(sampleDoctor.getName());
        appt.setAppointmentDateTime(LocalDateTime.now().plusDays(2));
        appt.setStatus(AppointmentStatus.CONFIRMED);
        appt.setProviderBookingReference("MED-AGR-849201");

        when(appointmentRepository.findByIdAndPatientId(appointmentId, patientId)).thenReturn(Optional.of(appt));
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        AppointmentResponseDto result = appointmentService.cancelAppointment(appointmentId, patientId, "Personal emergency");
        assertThat(result.getStatus()).isEqualTo("CANCELLED");
        assertThat(result.getCancellationReason()).isEqualTo("Personal emergency");
        verify(providerAdapterRegistry).cancel("MED-AGR-849201", "Personal emergency");
    }
}
