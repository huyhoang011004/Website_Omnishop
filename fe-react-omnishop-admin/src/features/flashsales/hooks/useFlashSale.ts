import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import {
  toFlashSalePayload,
  type FlashSaleFormValues,
} from '../flashsale.schema';
import { flashSaleService } from '../flashsale.service';
import type { FlashSale } from '../flashsale.types';

const FLASHSALES_QUERY_KEY = ['admin', 'flashsales'] as const;

export function useFlashSale() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editingFlashSale, setEditingFlashSale] = useState<FlashSale | null>(null);
  const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);
  const [deletingFlashSale, setDeletingFlashSale] = useState<FlashSale | null>(null);

  const listQuery = useQuery({
    queryKey: [...FLASHSALES_QUERY_KEY, page],
    queryFn: () => flashSaleService.getAll(page, 8),
  });

  const createMutation = useMutation({
    mutationFn: (values: FlashSaleFormValues) =>
      flashSaleService.create(toFlashSalePayload(values)),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã tạo đợt Flash Sale thành công!');
      setFormOpen(false);
      setEditingFlashSale(null);
      void queryClient.invalidateQueries({ queryKey: FLASHSALES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Tạo đợt Flash Sale thất bại.'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: FlashSaleFormValues }) =>
      flashSaleService.update(id, toFlashSalePayload(values)),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật Flash Sale thành công!');
      setFormOpen(false);
      setEditingFlashSale(null);
      void queryClient.invalidateQueries({ queryKey: FLASHSALES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Cập nhật Flash Sale thất bại.'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => flashSaleService.remove(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa đợt Flash Sale thành công!');
      setDeletingFlashSale(null);
      void queryClient.invalidateQueries({ queryKey: FLASHSALES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Xóa Flash Sale thất bại.'));
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: (id: string) => flashSaleService.toggleStatus(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã cập nhật trạng thái thành công!');
      void queryClient.invalidateQueries({ queryKey: FLASHSALES_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Thay đổi trạng thái thất bại.'));
    },
  });

  const openCreate = () => {
    setEditingFlashSale(null);
    setFormOpen(true);
  };

  const openEdit = async (id: string) => {
    setLoadingDetailId(id);
    try {
      const detail = await queryClient.fetchQuery({
        queryKey: [...FLASHSALES_QUERY_KEY, 'detail', id],
        queryFn: () => flashSaleService.getById(id),
        staleTime: 0,
      });
      setEditingFlashSale(detail);
      setFormOpen(true);
    } catch (err: unknown) {
      toast.error(
        extractErrorMessage(err, 'Không thể lấy thông tin chi tiết đợt Flash Sale'),
      );
    } finally {
      setLoadingDetailId(null);
    }
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingFlashSale(null);
  };

  return {
    flashSales: listQuery.data?.data ?? [],
    currentPage: listQuery.data?.currentPage ?? page,
    totalPages: listQuery.data?.totalPages ?? 1,
    totalCount: listQuery.data?.totalCount ?? 0,
    isLoading: listQuery.isLoading,
    isError: listQuery.isError,
    refetch: listQuery.refetch,
    setPage,
    formOpen,
    editingFlashSale,
    loadingDetailId,
    openCreate,
    openEdit,
    closeForm,
    deletingFlashSale,
    setDeletingFlashSale,
    createFlashSale: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateFlashSale: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteFlashSale: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
    toggleStatus: toggleStatusMutation.mutate,
    isTogglingStatus: toggleStatusMutation.isPending,
  };
}
