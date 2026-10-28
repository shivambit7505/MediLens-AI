package com.medilens.dto.provider;

import java.time.LocalDateTime;

public class AppointmentSlotDto {
    private String slotId;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
    private String displayTime; // e.g. "10:30 AM - 11:00 AM"
    private boolean available;
    private Double fee;

    public AppointmentSlotDto() {}

    public AppointmentSlotDto(String slotId, LocalDateTime startTime, LocalDateTime endTime, String displayTime, boolean available, Double fee) {
        this.slotId = slotId;
        this.startTime = startTime;
        this.endTime = endTime;
        this.displayTime = displayTime;
        this.available = available;
        this.fee = fee;
    }

    public String getSlotId() {
        return slotId;
    }

    public void setSlotId(String slotId) {
        this.slotId = slotId;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalDateTime startTime) {
        this.startTime = startTime;
    }

    public LocalDateTime getEndTime() {
        return endTime;
    }

    public void setEndTime(LocalDateTime endTime) {
        this.endTime = endTime;
    }

    public String getDisplayTime() {
        return displayTime;
    }

    public void setDisplayTime(String displayTime) {
        this.displayTime = displayTime;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public Double getFee() {
        return fee;
    }

    public void setFee(Double fee) {
        this.fee = fee;
    }
}
