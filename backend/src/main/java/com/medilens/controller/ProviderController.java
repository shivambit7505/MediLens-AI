package com.medilens.controller;

import com.medilens.dto.provider.AppointmentSlotDto;
import com.medilens.dto.provider.CareNavigationResponseDto;
import com.medilens.dto.provider.ProviderDto;
import com.medilens.security.UserPrincipal;
import com.medilens.service.AppointmentService;
import com.medilens.service.DoctorFinderService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/providers")
public class ProviderController {

    private final DoctorFinderService doctorFinderService;
    private final AppointmentService appointmentService;

    public ProviderController(DoctorFinderService doctorFinderService,
                              AppointmentService appointmentService) {
        this.doctorFinderService = doctorFinderService;
        this.appointmentService = appointmentService;
    }

    @GetMapping("/recommendations")
    public ResponseEntity<CareNavigationResponseDto> getCareNavigation(@AuthenticationPrincipal UserPrincipal principal) {
        UUID userId = principal != null ? principal.getId() : null;
        return ResponseEntity.ok(doctorFinderService.getCareNavigationForUser(userId));
    }

    @GetMapping("/search")
    public ResponseEntity<List<ProviderDto>> searchProviders(
            @RequestParam(value = "specialty", required = false) String specialty,
            @RequestParam(value = "query", required = false) String query,
            @RequestParam(value = "city", required = false) String city,
            @RequestParam(value = "pinCode", required = false) String pinCode,
            @RequestParam(value = "lat", required = false) Double lat,
            @RequestParam(value = "lon", required = false) Double lon,
            @RequestParam(value = "radiusKm", required = false) Double radiusKm,
            @RequestParam(value = "telehealthOnly", required = false, defaultValue = "false") Boolean telehealthOnly,
            @RequestParam(value = "verifiedOnly", required = false, defaultValue = "false") Boolean verifiedOnly
    ) {
        return ResponseEntity.ok(doctorFinderService.searchProviders(
                specialty, query, city, pinCode, lat, lon, radiusKm, telehealthOnly, verifiedOnly
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProviderDto> getProviderById(@PathVariable("id") String id) {
        return doctorFinderService.getProviderById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/slots")
    public ResponseEntity<List<AppointmentSlotDto>> getProviderSlots(
            @PathVariable("id") String id,
            @RequestParam(value = "date", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(appointmentService.getAvailableSlots(id, date));
    }
}
