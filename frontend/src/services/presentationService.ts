import { api } from '../lib/axiosConfig';
import type { Presentation, CreatePresentationData, UpdatePresentationData } from '../types/presentation';

export const presentationService = {
  async getPresentations(): Promise<Presentation[]> {
    const response = await api.get<Presentation[]>('/presentations');
    return response.data;
  },

  async getPresentation(id: string): Promise<Presentation> {
    const response = await api.get<Presentation>(`/presentations/${id}`);
    return response.data;
  },

  async createPresentation(data: CreatePresentationData): Promise<Presentation> {
    const response = await api.post<Presentation>('/presentations', data);
    return response.data;
  },

  async updatePresentation(id: string, data: UpdatePresentationData): Promise<Presentation> {
    const response = await api.put<Presentation>(`/presentations/${id}`, data);
    return response.data;
  },

  async deletePresentation(id: string): Promise<void> {
    await api.delete(`/presentations/${id}`);
  },
};