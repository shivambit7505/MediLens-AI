package com.medilens.controller;

import com.medilens.dto.provider.CareNavigationResponseDto;
import com.medilens.dto.provider.ProviderSearchRequest;
import com.medilens.dto.provider.ProviderSearchResponseDto;
import com.medilens.security.UserPrincipal;
import com.medilens.service.DoctorFinderService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/providers")
public class ProviderController {

    private final DoctorFinderService doctorFinderService;

    public ProviderController(DoctorFinderService doctorFinderService) {
        this.doctorFinderService = doctorFinderService;
    }

    @GetMapping("/recommendations")
    public ResponseEntity<CareNavigationResponseDto> getCareNavigation(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(value = "reportId", required = false) UUID reportId
    ) {
        return ResponseEntity.ok(doctorFinderService.getCareNavigationForUser(principal.getId(), reportId));
    }

    @PostMapping("/search")
    public ResponseEntity<ProviderSearchResponseDto> searchProviders(
            @Valid @RequestBody ProviderSearchRequest request
    ) {
        return ResponseEntity.ok(doctorFinderService.searchProviders(
                request.getSpecialty().trim(),
                request.getCity().trim(),
                request.isTelehealthOnly()
        ));
    }
}
