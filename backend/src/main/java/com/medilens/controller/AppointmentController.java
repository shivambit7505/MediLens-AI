package com.medilens.controller;

import com.medilens.dto.provider.AppointmentBookingRequestDto;
import com.medilens.dto.provider.AppointmentResponseDto;
import com.medilens.dto.provider.AppointmentSlotDto;
import com.medilens.security.UserPrincipal;
import com.medilens.service.AppointmentService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @GetMapping("/slots")
    public ResponseEntity<List<AppointmentSlotDto>> getAvailableSlots(
            @RequestParam("providerId") String providerId,
            @RequestParam(value = "date", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(appointmentService.getAvailableSlots(providerId, date));
    }

    @PostMapping("/book")
    public ResponseEntity<AppointmentResponseDto> bookAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AppointmentBookingRequestDto request
    ) {
        UUID userId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(appointmentService.bookAppointment(userId, request));
    }

    @GetMapping("/my")
    public ResponseEntity<List<AppointmentResponseDto>> getMyAppointments(
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        UUID userId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(appointmentService.getMyAppointments(userId));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<AppointmentResponseDto> cancelAppointment(
            @PathVariable("id") UUID appointmentId,
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody(required = false) Map<String, String> body
    ) {
        UUID userId = principal != null ? principal.getId() : null;
        String reason = body != null ? body.get("reason") : null;
        return ResponseEntity.ok(appointmentService.cancelAppointment(appointmentId, userId, reason));
    }
}
