import { apiClient } from './client';
import { CareNavigationResponse, Provider, AppointmentSlot } from '../types';

export const providerApi = {
  getCareNavigation: async (): Promise<CareNavigationResponse> => {
    const res = await apiClient.get<CareNavigationResponse>('/providers/recommendations');
    return res.data;
  },

  searchProviders: async (params?: {
    specialty?: string;
    query?: string;
    city?: string;
    pinCode?: string;
    lat?: number;
    lon?: number;
    radiusKm?: number;
    telehealthOnly?: boolean;
    verifiedOnly?: boolean;
  }): Promise<Provider[]> => {
    const res = await apiClient.get<Provider[]>('/providers/search', { params });
    return res.data;
  },

  getProviderById: async (id: string): Promise<Provider> => {
    const res = await apiClient.get<Provider>(`/providers/${id}`);
    return res.data;
  },

  getProviderSlots: async (id: string, date?: string): Promise<AppointmentSlot[]> => {
    const res = await apiClient.get<AppointmentSlot[]>(`/providers/${id}/slots`, {
      params: date ? { date } : undefined,
    });
    return res.data;
  },
};
