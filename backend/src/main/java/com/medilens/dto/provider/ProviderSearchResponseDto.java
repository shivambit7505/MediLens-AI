package com.medilens.dto.provider;

import java.util.ArrayList;
import java.util.List;

public class ProviderSearchResponseDto {
    private boolean available;
    private List<ProviderDto> providers = new ArrayList<>();
    private String message;

    public ProviderSearchResponseDto() {}

    public ProviderSearchResponseDto(boolean available, List<ProviderDto> providers, String message) {
        this.available = available;
        this.providers = providers;
        this.message = message;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public List<ProviderDto> getProviders() {
        return providers;
    }

    public void setProviders(List<ProviderDto> providers) {
        this.providers = providers;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
