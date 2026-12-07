import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { settingsService } from '../settings.service';
import type { StoreSettings } from '../settings.types';

export const STORE_SETTINGS_KEYS = {
  public: ['store-settings', 'public'] as const,
  admin: ['store-settings', 'admin'] as const,
};

export function usePublicStoreSettings() {
  return useQuery({
    queryKey: STORE_SETTINGS_KEYS.public,
    queryFn: settingsService.getPublic,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useAdminStoreSettings() {
  return useQuery({
    queryKey: STORE_SETTINGS_KEYS.admin,
    queryFn: settingsService.getAdmin,
  });
}

export function useUpdateStoreSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<StoreSettings>) => settingsService.update(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['store-settings'] });
    },
  });
}
