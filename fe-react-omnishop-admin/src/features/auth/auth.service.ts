import { getOrRefreshAccessToken, httpClient } from '@/lib/http-client';
import type { User } from '@/types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  accessToken: string;
  refreshToken?: string;
}

export interface ProfileResponse {
  success: boolean;
  data: User;
}

interface RawProfileResponse {
  success: boolean;
  data: User | { user: User; studentProfile?: unknown };
}

export const authService = {
  login: (payload: LoginPayload) =>
    httpClient.post<LoginResponse>('/auth/login', payload),

  refresh: async (): Promise<{ accessToken: string | null }> => {
    const accessToken = await getOrRefreshAccessToken();
    return { accessToken };
  },

  logout: () => httpClient.post<{ success: boolean }>('/auth/logout'),

  getProfile: async (): Promise<ProfileResponse> => {
    const res = await httpClient.get<RawProfileResponse>('/accounts/profile');
    const user =
      typeof res.data === 'object' &&
      res.data !== null &&
      'user' in res.data &&
      res.data.user
        ? res.data.user
        : (res.data as User);
    return { success: res.success, data: user };
  },
};
