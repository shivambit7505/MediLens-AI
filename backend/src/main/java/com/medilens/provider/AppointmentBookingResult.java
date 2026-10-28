package com.medilens.provider;

import com.medilens.model.AppointmentStatus;

public class AppointmentBookingResult {
    private boolean success;
    private String bookingReference;
    private String message;
    private AppointmentStatus status;
    private String providerId;

    public AppointmentBookingResult() {}

    public static AppointmentBookingResult success(String bookingReference, String message, String providerId) {
        AppointmentBookingResult res = new AppointmentBookingResult();
        res.success = true;
        res.bookingReference = bookingReference;
        res.message = message;
        res.status = AppointmentStatus.CONFIRMED;
        res.providerId = providerId;
        return res;
    }

    public static AppointmentBookingResult failure(String message, String providerId) {
        AppointmentBookingResult res = new AppointmentBookingResult();
        res.success = false;
        res.bookingReference = null;
        res.message = message;
        res.status = AppointmentStatus.FAILED;
        res.providerId = providerId;
        return res;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getBookingReference() {
        return bookingReference;
    }

    public void setBookingReference(String bookingReference) {
        this.bookingReference = bookingReference;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public AppointmentStatus getStatus() {
        return status;
    }

    public void setStatus(AppointmentStatus status) {
        this.status = status;
    }

    public String getProviderId() {
        return providerId;
    }

    public void setProviderId(String providerId) {
        this.providerId = providerId;
    }
}
