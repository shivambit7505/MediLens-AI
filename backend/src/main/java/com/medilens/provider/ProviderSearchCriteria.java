package com.medilens.provider;

public class ProviderSearchCriteria {
    private String query;
    private String specialty;
    private String city;
    private String pinCode;
    private Double latitude;
    private Double longitude;
    private Double radiusKm;
    private Boolean telehealthOnly;
    private Boolean verifiedOnly;

    public ProviderSearchCriteria() {}

    public ProviderSearchCriteria(String query, String specialty, String city, String pinCode,
                                  Double latitude, Double longitude, Double radiusKm,
                                  Boolean telehealthOnly, Boolean verifiedOnly) {
        this.query = query;
        this.specialty = specialty;
        this.city = city;
        this.pinCode = pinCode;
        this.latitude = latitude;
        this.longitude = longitude;
        this.radiusKm = radiusKm;
        this.telehealthOnly = telehealthOnly;
        this.verifiedOnly = verifiedOnly;
    }

    public String getQuery() {
        return query;
    }

    public void setQuery(String query) {
        this.query = query;
    }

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

    public String getPinCode() {
        return pinCode;
    }

    public void setPinCode(String pinCode) {
        this.pinCode = pinCode;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public Double getRadiusKm() {
        return radiusKm;
    }

    public void setRadiusKm(Double radiusKm) {
        this.radiusKm = radiusKm;
    }

    public Boolean getTelehealthOnly() {
        return telehealthOnly;
    }

    public void setTelehealthOnly(Boolean telehealthOnly) {
        this.telehealthOnly = telehealthOnly;
    }

    public Boolean getVerifiedOnly() {
        return verifiedOnly;
    }

    public void setVerifiedOnly(Boolean verifiedOnly) {
        this.verifiedOnly = verifiedOnly;
    }
}
