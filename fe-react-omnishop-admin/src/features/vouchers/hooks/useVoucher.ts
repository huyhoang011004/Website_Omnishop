import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/error-handler';
import { toVoucherPayload, type VoucherFormValues } from '../voucher.schema';
import { voucherService } from '../voucher.service';
import type { Voucher, VoucherFilterTab } from '../voucher.types';

const VOUCHERS_QUERY_KEY = ['admin', 'vouchers'] as const;

export function useVoucher() {
  const queryClient = useQueryClient();
  const [filterTab, setFilterTab] = useState<VoucherFilterTab>('all');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [deletingVoucher, setDeletingVoucher] = useState<Voucher | null>(null);

  const vouchersQuery = useQuery({
    queryKey: VOUCHERS_QUERY_KEY,
    queryFn: voucherService.getAll,
  });

  const createMutation = useMutation({
    mutationFn: (values: VoucherFormValues) =>
      voucherService.create(toVoucherPayload(values)),
    onSuccess: () => {
      toast.success('Đã phát hành voucher mới thành công!');
      setCreateOpen(false);
      void queryClient.invalidateQueries({ queryKey: VOUCHERS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Không thể tạo voucher'));
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, values }: { id: string; values: VoucherFormValues }) =>
      voucherService.update(id, toVoucherPayload(values)),
    onSuccess: () => {
      toast.success('Đã cập nhật voucher thành công!');
      setEditingVoucher(null);
      void queryClient.invalidateQueries({ queryKey: VOUCHERS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Không thể cập nhật voucher'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => voucherService.remove(id),
    onSuccess: () => {
      toast.success('Đã xóa voucher thành công!');
      setDeletingVoucher(null);
      void queryClient.invalidateQueries({ queryKey: VOUCHERS_QUERY_KEY });
    },
    onError: (err: unknown) => {
      toast.error(extractErrorMessage(err, 'Không thể xóa voucher'));
    },
  });

  const allVouchers = useMemo(
    () => vouchersQuery.data ?? [],
    [vouchersQuery.data],
  );

  const filteredVouchers = useMemo(() => {
    const now = Date.now();
    const keyword = search.trim().toLowerCase();

    return allVouchers.filter((v) => {
      const isExpired = new Date(v.expiryDate).getTime() < now;
      const isActive = v.isActive !== false;

      if (filterTab === 'active' && (!isActive || isExpired)) return false;
      if (filterTab === 'expired' && !isExpired) return false;
      if (filterTab === 'locked' && isActive) return false;

      if (keyword && !v.code.toLowerCase().includes(keyword)) return false;
      return true;
    });
  }, [allVouchers, filterTab, search]);

  return {
    vouchers: filteredVouchers,
    totalCount: allVouchers.length,
    isLoading: vouchersQuery.isLoading,
    isError: vouchersQuery.isError,
    refetch: vouchersQuery.refetch,
    filterTab,
    setFilterTab,
    search,
    setSearch,
    createOpen,
    setCreateOpen,
    editingVoucher,
    setEditingVoucher,
    deletingVoucher,
    setDeletingVoucher,
    createVoucher: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateVoucher: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteVoucher: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
