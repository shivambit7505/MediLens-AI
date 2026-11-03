package com.medilens.service;

import com.medilens.dto.provider.ProviderDto;

import java.util.List;

public interface ProviderDirectoryClient {
    boolean isAvailable();

    List<ProviderDto> search(String specialty, String city, boolean telehealthOnly);
}
