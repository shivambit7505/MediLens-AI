import { apiClient } from './client';
import { Appointment, AppointmentBookingRequest, AppointmentSlot } from '../types';

export const appointmentApi = {
  getAvailableSlots: async (providerId: string, date?: string): Promise<AppointmentSlot[]> => {
    const res = await apiClient.get<AppointmentSlot[]>('/appointments/slots', {
      params: { providerId, date },
    });
    return res.data;
  },

  bookAppointment: async (request: AppointmentBookingRequest): Promise<Appointment> => {
    const res = await apiClient.post<Appointment>('/appointments/book', request);
    return res.data;
  },

  getMyAppointments: async (): Promise<Appointment[]> => {
    const res = await apiClient.get<Appointment[]>('/appointments/my');
    return res.data;
  },

  cancelAppointment: async (appointmentId: string, reason?: string): Promise<Appointment> => {
    const res = await apiClient.post<Appointment>(`/appointments/${appointmentId}/cancel`, {
      reason,
    });
    return res.data;
  },
};
