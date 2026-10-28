package com.medilens.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class IndianLocationServiceTest {

    private final IndianLocationService locationService = new IndianLocationService();

    @Test
    @DisplayName("Should resolve Delhi and Agra PIN codes to accurate coordinates")
    void testResolvePinCodes() {
        Optional<IndianLocationService.LocationCoordinates> delhi = locationService.resolveLocation("110029");
        assertThat(delhi).isPresent();
        assertThat(delhi.get().placeName()).contains("Safdarjung / AIIMS");
        assertThat(delhi.get().latitude()).isBetween(28.0, 29.0);

        Optional<IndianLocationService.LocationCoordinates> agra = locationService.resolveLocation("282002");
        assertThat(agra).isPresent();
        assertThat(agra.get().placeName()).contains("Agra");
        assertThat(agra.get().latitude()).isBetween(27.0, 28.0);
    }

    @Test
    @DisplayName("Should resolve city names case-insensitively")
    void testResolveCityNames() {
        Optional<IndianLocationService.LocationCoordinates> mumbai = locationService.resolveLocation("mumbai");
        assertThat(mumbai).isPresent();
        assertThat(mumbai.get().placeName()).contains("Mumbai");

        Optional<IndianLocationService.LocationCoordinates> blr = locationService.resolveLocation("Bengaluru");
        assertThat(blr).isPresent();
        assertThat(blr.get().placeName()).contains("Bengaluru");
    }

    @Test
    @DisplayName("Should calculate Haversine distance correctly between Delhi and Agra (approx ~180-210 km)")
    void testCalculateDistance() {
        // Delhi: 28.6139, 77.2090 ; Agra: 27.1850, 78.0050
        double dist = locationService.calculateDistanceKm(28.6139, 77.2090, 27.1850, 78.0050);
        assertThat(dist).isBetween(170.0, 210.0);
    }
}
