import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import { toBannerPayload, type BannerFormValues } from '../banner.schema';
import { bannerService } from '../banner.service';
import type { Banner, BannerPosition } from '../banner.types';

const BANNERS_QUERY_KEY = ['admin', 'banners'] as const;

export function useBanner() {
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [defaultPosition, setDefaultPosition] = useState<BannerPosition>('carousel');
  const [deletingBanner, setDeletingBanner] = useState<Banner | null>(null);

  const bannersQuery = useQuery({
    queryKey: BANNERS_QUERY_KEY,
    queryFn: bannerService.getAll,
  });

  const createMutation = useMutation({
    mutationFn: (values: BannerFormValues) =>
      bannerService.create(toBannerPayload(values)),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã thêm banner mới thành công!');
      setFormOpen(false);
      setEditingBanner(null);
      void queryClient.invalidateQueries({ queryKey: BANNERS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Lỗi kết nối khi tạo banner'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: BannerFormValues }) =>
      bannerService.update(id, toBannerPayload(values)),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật banner thành công!');
      setFormOpen(false);
      setEditingBanner(null);
      void queryClient.invalidateQueries({ queryKey: BANNERS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Lỗi kết nối khi cập nhật banner'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => bannerService.remove(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa banner thành công!');
      setDeletingBanner(null);
      void queryClient.invalidateQueries({ queryKey: BANNERS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Lỗi kết nối khi xóa banner'));
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => bannerService.uploadImage(file),
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Lỗi kết nối khi upload ảnh'));
    },
  });

  const openAdd = (position: BannerPosition) => {
    setEditingBanner(null);
    setDefaultPosition(position);
    setFormOpen(true);
  };

  const openEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setDefaultPosition(banner.position);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingBanner(null);
  };

  return {
    banners: bannersQuery.data ?? [],
    isLoading: bannersQuery.isLoading,
    isError: bannersQuery.isError,
    refetch: bannersQuery.refetch,
    formOpen,
    editingBanner,
    defaultPosition,
    openAdd,
    openEdit,
    closeForm,
    deletingBanner,
    setDeletingBanner,
    createBanner: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateBanner: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteBanner: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    uploadImage: uploadMutation.mutateAsync,
    isUploading: uploadMutation.isPending,
  };
}
