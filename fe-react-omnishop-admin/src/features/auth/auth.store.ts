import { create } from 'zustand';
import { configureHttpClient } from '@/lib/http-client';
import type { User } from '@/types';
import { authService } from './auth.service';

export interface AdminAuthState {
  accessToken: string | null;
  user: User | null;
  isInitialized: boolean;
  isLoading: boolean;
  setAccessToken: (token: string | null) => void;
  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  bootstrapSession: () => Promise<void>;
  clearAuth: () => void;
}

let bootstrapPromise: Promise<void> | null = null;

export const useAdminAuthStore = create<AdminAuthState>((set) => ({
  accessToken: null,
  user: null,
  isInitialized: false,
  isLoading: false,

  setAccessToken: (token) => set({ accessToken: token }),
  setUser: (user) => set({ user }),

  clearAuth: () => set({ accessToken: null, user: null, isInitialized: true }),

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const res = await authService.login({ email, password });
      set({ accessToken: res.accessToken });
      const profileRes = await authService.getProfile();
      set({ user: profileRes.data, isInitialized: true, isLoading: false });
      return profileRes.data;
    } catch (error) {
      set({ accessToken: null, user: null, isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    try {
      await authService.logout();
    } catch {
      // Bỏ qua lỗi network khi logout
    } finally {
      set({ accessToken: null, user: null, isInitialized: true });
    }
  },

  bootstrapSession: async () => {
    if (bootstrapPromise) {
      return bootstrapPromise;
    }

    bootstrapPromise = (async () => {
      set({ isLoading: true });
      try {
        const refreshRes = await authService.refresh();
        if (refreshRes.accessToken) {
          set({ accessToken: refreshRes.accessToken });
          const profileRes = await authService.getProfile();
          set({ user: profileRes.data, isInitialized: true, isLoading: false });
          return;
        }
        set({
          accessToken: null,
          user: null,
          isInitialized: true,
          isLoading: false,
        });
      } catch {
        set({
          accessToken: null,
          user: null,
          isInitialized: true,
          isLoading: false,
        });
      } finally {
        bootstrapPromise = null;
      }
    })();

    return bootstrapPromise;
  },
}));

configureHttpClient({
  getAccessToken: () => useAdminAuthStore.getState().accessToken,
  setAccessToken: (token) => useAdminAuthStore.getState().setAccessToken(token),
  onAuthFailure: () => {
    useAdminAuthStore.getState().clearAuth();
    if (window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
  },
});
