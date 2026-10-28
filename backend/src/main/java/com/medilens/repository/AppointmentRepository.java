package com.medilens.repository;

import com.medilens.model.Appointment;
import com.medilens.model.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {

    List<Appointment> findByPatientIdOrderByAppointmentDateTimeDesc(UUID patientId);

    Optional<Appointment> findByIdAndPatientId(UUID id, UUID patientId);

    boolean existsByIdempotencyKey(String idempotencyKey);

    Optional<Appointment> findByIdempotencyKey(String idempotencyKey);

    long countByProviderIdAndAppointmentDateTimeAndStatusNot(
            String providerId,
            LocalDateTime appointmentDateTime,
            AppointmentStatus status
    );
}
