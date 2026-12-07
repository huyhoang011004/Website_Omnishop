import { httpClient } from '@/lib/http-client';
import type {
  StoreSettings,
  StoreSettingsResponse,
  StoreSettingUploadResponse,
} from './settings.types';

export const settingsService = {
  getPublic: async (): Promise<StoreSettings> => {
    const res = await httpClient.get<StoreSettingsResponse>('/settings/public');
    return res.data;
  },

  getAdmin: async (): Promise<StoreSettings> => {
    const res = await httpClient.get<StoreSettingsResponse>('/settings');
    return res.data;
  },

  update: async (payload: Partial<StoreSettings>): Promise<StoreSettingsResponse> => {
    return httpClient.put<StoreSettingsResponse>('/settings', payload);
  },

  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await httpClient.post<StoreSettingUploadResponse>(
      '/settings/upload',
      formData,
    );
    if (!res.url) {
      throw new Error(res.message || 'Lỗi khi upload ảnh cấu hình');
    }
    return res.url;
  },
};
