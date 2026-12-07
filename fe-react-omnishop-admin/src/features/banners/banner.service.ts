import { httpClient } from '@/lib/http-client';
import type {
  Banner,
  BannerListResponse,
  BannerMutationResponse,
  BannerPayload,
  BannerUploadResponse,
} from './banner.types';

export const bannerService = {
  getAll: async (): Promise<Banner[]> => {
    const res = await httpClient.get<BannerListResponse>('/banners');
    return res.data ?? [];
  },

  create: async (payload: BannerPayload): Promise<BannerMutationResponse> => {
    return httpClient.post<BannerMutationResponse>('/banners', payload);
  },

  update: async (
    id: string,
    payload: Partial<BannerPayload>,
  ): Promise<BannerMutationResponse> => {
    return httpClient.put<BannerMutationResponse>(`/banners/${id}`, payload);
  },

  remove: async (id: string): Promise<BannerMutationResponse> => {
    return httpClient.delete<BannerMutationResponse>(`/banners/${id}`);
  },

  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await httpClient.post<BannerUploadResponse>(
      '/banners/upload',
      formData,
    );
    if (!res.url) {
      throw new Error(res.message || 'Lỗi khi upload ảnh');
    }
    return res.url;
  },
};
