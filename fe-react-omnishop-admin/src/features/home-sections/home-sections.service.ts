import { httpClient } from '@/lib/http-client';
import type {
  HomeSection,
  HomeSectionListResponse,
  HomeSectionMutationResponse,
  HomeSectionPayload,
} from './home-sections.types';

export const homeSectionsService = {
  getAllAdmin: async (): Promise<HomeSection[]> => {
    const res = await httpClient.get<HomeSectionListResponse>('/home-sections/admin');
    return res.data ?? [];
  },

  create: async (payload: HomeSectionPayload): Promise<HomeSectionMutationResponse> => {
    return httpClient.post<HomeSectionMutationResponse>('/home-sections', payload);
  },

  update: async (
    id: string,
    payload: Partial<HomeSectionPayload>,
  ): Promise<HomeSectionMutationResponse> => {
    return httpClient.put<HomeSectionMutationResponse>(`/home-sections/${id}`, payload);
  },

  reorder: async (items: Array<{ id: string; order: number }>): Promise<HomeSection[]> => {
    const res = await httpClient.put<HomeSectionListResponse>('/home-sections/reorder', {
      items,
    });
    return res.data ?? [];
  },

  remove: async (id: string): Promise<HomeSectionMutationResponse> => {
    return httpClient.delete<HomeSectionMutationResponse>(`/home-sections/${id}`);
  },
};
