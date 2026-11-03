package com.medilens.dto.provider;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ProviderSearchRequest {
    @NotBlank
    @Size(max = 100)
    private String specialty;

    @NotBlank
    @Size(max = 100)
    private String city;

    private boolean telehealthOnly;

    @AssertTrue(message = "Consent is required before sharing specialty and city with a provider directory")
    private boolean consentToShare;

    public String getSpecialty() {
        return specialty;
    }

    public void setSpecialty(String specialty) {
        this.specialty = specialty;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public boolean isTelehealthOnly() {
        return telehealthOnly;
    }

    public void setTelehealthOnly(boolean telehealthOnly) {
        this.telehealthOnly = telehealthOnly;
    }

    public boolean isConsentToShare() {
        return consentToShare;
    }

    public void setConsentToShare(boolean consentToShare) {
        this.consentToShare = consentToShare;
    }
}
