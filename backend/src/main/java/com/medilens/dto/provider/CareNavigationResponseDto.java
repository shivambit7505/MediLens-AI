package com.medilens.dto.provider;

import java.util.ArrayList;
import java.util.List;

public class CareNavigationResponseDto {
    private List<SpecialtyRecommendationDto> recommendations = new ArrayList<>();
    private boolean providerDirectoryAvailable;
    private boolean appointmentBookingAvailable;
    private String providerDirectoryMessage;
    private String statutoryDisclaimer;

    public CareNavigationResponseDto() {}

    public CareNavigationResponseDto(List<SpecialtyRecommendationDto> recommendations,
                                     boolean providerDirectoryAvailable,
                                     boolean appointmentBookingAvailable,
                                     String providerDirectoryMessage,
                                     String statutoryDisclaimer) {
        this.recommendations = recommendations;
        this.providerDirectoryAvailable = providerDirectoryAvailable;
        this.appointmentBookingAvailable = appointmentBookingAvailable;
        this.providerDirectoryMessage = providerDirectoryMessage;
        this.statutoryDisclaimer = statutoryDisclaimer;
    }

    public List<SpecialtyRecommendationDto> getRecommendations() {
        return recommendations;
    }

    public void setRecommendations(List<SpecialtyRecommendationDto> recommendations) {
        this.recommendations = recommendations;
    }

    public boolean isProviderDirectoryAvailable() {
        return providerDirectoryAvailable;
    }

    public void setProviderDirectoryAvailable(boolean providerDirectoryAvailable) {
        this.providerDirectoryAvailable = providerDirectoryAvailable;
    }

    public boolean isAppointmentBookingAvailable() {
        return appointmentBookingAvailable;
    }

    public void setAppointmentBookingAvailable(boolean appointmentBookingAvailable) {
        this.appointmentBookingAvailable = appointmentBookingAvailable;
    }

    public String getProviderDirectoryMessage() {
        return providerDirectoryMessage;
    }

    public void setProviderDirectoryMessage(String providerDirectoryMessage) {
        this.providerDirectoryMessage = providerDirectoryMessage;
    }

    public String getStatutoryDisclaimer() {
        return statutoryDisclaimer;
    }

    public void setStatutoryDisclaimer(String statutoryDisclaimer) {
        this.statutoryDisclaimer = statutoryDisclaimer;
    }
}
