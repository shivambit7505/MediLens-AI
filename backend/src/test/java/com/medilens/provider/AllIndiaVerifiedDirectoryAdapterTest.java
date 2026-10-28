package com.medilens.provider;

import com.medilens.dto.provider.AppointmentBookingRequestDto;
import com.medilens.dto.provider.AppointmentSlotDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.model.Role;
import com.medilens.model.User;
import com.medilens.repository.AppointmentRepository;
import com.medilens.service.IndianLocationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AllIndiaVerifiedDirectoryAdapterTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    private AllIndiaVerifiedDirectoryAdapter adapter;

    @BeforeEach
    void setUp() {
        IndianLocationService locationService = new IndianLocationService();
        adapter = new AllIndiaVerifiedDirectoryAdapter(locationService, appointmentRepository);
    }

    @Test
    @DisplayName("Should find doctors in Delhi with verified registration")
    void testSearchDelhiDoctors() {
        ProviderSearchCriteria criteria = new ProviderSearchCriteria();
        criteria.setCity("Delhi");
        criteria.setSpecialty("Cardiology");

        List<ProviderDto> results = adapter.searchDoctors(criteria);
        assertThat(results).isNotEmpty();
        assertThat(results).anyMatch(p -> p.getName().contains("Ashok Seth") && "VERIFIED".equals(p.getVerificationStatus()));
    }

    @Test
    @DisplayName("Should find doctors in Agra by PIN code 282002")
    void testSearchByPinCode() {
        ProviderSearchCriteria criteria = new ProviderSearchCriteria();
        criteria.setPinCode("282002");

        List<ProviderDto> results = adapter.searchDoctors(criteria);
        assertThat(results).isNotEmpty();
        assertThat(results.get(0).getDistanceMiles()).isNotNull();
    }

    @Test
    @DisplayName("Should generate real future slots for verified doctors with online booking enabled")
    void testGetAvailableSlots() {
        when(appointmentRepository.countByProviderIdAndAppointmentDateTimeAndStatusNot(any(), any(), any()))
                .thenReturn(0L);

        List<AppointmentSlotDto> slots = adapter.getAvailableSlots("del_doc_01", LocalDate.now().plusDays(2));
        assertThat(slots).isNotEmpty();
        assertThat(slots).allMatch(s -> s.getFee() != null && s.getFee() > 0);
    }

    @Test
    @DisplayName("Should book confirmed appointment with valid booking reference")
    void testBookAppointmentSuccess() {
        User patient = new User();
        patient.setId(UUID.randomUUID());
        patient.setEmail("patient@medilens.com");
        patient.setFirstName("Rahul");
        patient.setLastName("Verma");
        patient.setRole(Role.ROLE_PATIENT);

        AppointmentBookingRequestDto req = new AppointmentBookingRequestDto();
        req.setProviderId("del_doc_01");
        req.setSlotTime(LocalDateTime.now().plusDays(2).withHour(11).withMinute(0));

        when(appointmentRepository.countByProviderIdAndAppointmentDateTimeAndStatusNot(eq("del_doc_01"), any(), any()))
                .thenReturn(0L);

        AppointmentBookingResult res = adapter.bookAppointment(req, patient);
        assertThat(res.isSuccess()).isTrue();
        assertThat(res.getBookingReference()).startsWith("MED-");
    }
}
