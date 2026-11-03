import { apiClient } from './client';
import { CareNavigationResponse, ProviderSearchRequest, ProviderSearchResponse } from '../types';

export const providerApi = {
  getCareNavigation: async (reportId?: string): Promise<CareNavigationResponse> => {
    const res = await apiClient.get<CareNavigationResponse>('/providers/recommendations', {
      params: reportId ? { reportId } : undefined,
    });
    return res.data;
  },

  searchProviders: async (request: ProviderSearchRequest): Promise<ProviderSearchResponse> => {
    const res = await apiClient.post<ProviderSearchResponse>('/providers/search', request);
    return res.data;
  },
};
