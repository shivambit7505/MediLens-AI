package com.medilens.service;

import com.medilens.dto.provider.ProviderDto;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Component
public class UnavailableProviderDirectoryClient implements ProviderDirectoryClient {
    @Override
    public boolean isAvailable() {
        return false;
    }

    @Override
    public List<ProviderDto> search(String specialty, String city, boolean telehealthOnly) {
        return Collections.emptyList();
    }
}
