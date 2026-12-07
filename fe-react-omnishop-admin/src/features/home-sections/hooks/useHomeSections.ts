import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { homeSectionsService } from '../home-sections.service';
import type { HomeSectionPayload } from '../home-sections.types';

const HOME_SECTIONS_KEY = ['home-sections', 'admin'] as const;

export function useHomeSections() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: HOME_SECTIONS_KEY,
    queryFn: homeSectionsService.getAllAdmin,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: HOME_SECTIONS_KEY });
  };

  const createMutation = useMutation({
    mutationFn: (payload: HomeSectionPayload) => homeSectionsService.create(payload),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<HomeSectionPayload> }) =>
      homeSectionsService.update(id, payload),
    onSuccess: invalidate,
  });

  const reorderMutation = useMutation({
    mutationFn: (items: Array<{ id: string; order: number }>) =>
      homeSectionsService.reorder(items),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => homeSectionsService.remove(id),
    onSuccess: invalidate,
  });

  return {
    sections: query.data ?? [],
    isLoading: query.isLoading,
    createMutation,
    updateMutation,
    reorderMutation,
    deleteMutation,
  };
}
