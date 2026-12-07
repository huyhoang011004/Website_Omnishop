import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useBranchScope } from '@/contexts/branch-scope';
import { extractErrorMessage } from '@/lib/error-handler';
import { orderService } from '../order.service';
import type { AdminOrder } from '../order.types';

const ORDER_PAGE_LIMIT = 20;

export function useOrder() {
  const queryClient = useQueryClient();
  const { activeBranchId } = useBranchScope();
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [showOrderDetailsModal, setShowOrderDetailsModal] = useState(false);
  const [showDeleteOrderModal, setShowDeleteOrderModal] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  useEffect(() => {
    setPage(1);
  }, [activeBranchId]);

  const ordersQueryKey = useMemo(
    () =>
      [
        'admin',
        'orders',
        activeBranchId ?? 'all',
        page,
        orderStatusFilter,
      ] as const,
    [activeBranchId, page, orderStatusFilter],
  );

  const ordersQuery = useQuery({
    queryKey: ordersQueryKey,
    queryFn: () =>
      orderService.getAll({
        branchId: activeBranchId,
        page,
        limit: ORDER_PAGE_LIMIT,
        status: orderStatusFilter,
      }),
  });

  const ordersData = useMemo(
    () => ordersQuery.data?.items ?? [],
    [ordersQuery.data],
  );
  const totalOrders = ordersQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalOrders / ORDER_PAGE_LIMIT));

  const handleStatusFilterChange = (status: string) => {
    setPage(1);
    setOrderStatusFilter(status);
  };

  const filteredOrders = useMemo(() => {
    const keyword = orderSearch.trim().toLowerCase();
    return ordersData.filter((order) => {
      const matchesSearch =
        !keyword ||
        order._id.toLowerCase().includes(keyword) ||
        order.shippingAddress?.fullName?.toLowerCase().includes(keyword) ||
        order.shippingAddress?.phone?.includes(keyword);

      const matchesStatus =
        orderStatusFilter === 'all' || order.orderStatus === orderStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [ordersData, orderSearch, orderStatusFilter]);

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      orderService.updateStatus(id, status),
    onSuccess: (res, { id, status }) => {
      toast.success(res.message || 'Đã cập nhật trạng thái đơn hàng thành công!');
      void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      setSelectedOrder((prev) => {
        if (!prev || prev._id !== id) return prev;
        return {
          ...prev,
          orderStatus: status,
          isDelivered: status === 'Đã giao' ? true : prev.isDelivered,
          deliveredAt: status === 'Đã giao' ? new Date().toISOString() : prev.deliveredAt,
        };
      });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Cập nhật trạng thái đơn hàng thất bại.'));
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: (id: string) => orderService.remove(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Đã xóa đơn hàng thành công!');
      setShowDeleteOrderModal(false);
      setShowOrderDetailsModal(false);
      setSelectedOrder(null);
      if (ordersData.length <= 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      }
      void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
    onError: (err) => {
      toast.error(extractErrorMessage(err, 'Xóa đơn hàng thất bại.'));
    },
  });

  return {
    ordersData,
    filteredOrders,
    page,
    setPage,
    totalPages,
    totalOrders,
    orderLoading: ordersQuery.isLoading,
    isError: ordersQuery.isError,
    refetch: ordersQuery.refetch,
    selectedOrder,
    setSelectedOrder,
    showOrderDetailsModal,
    setShowOrderDetailsModal,
    showDeleteOrderModal,
    setShowDeleteOrderModal,
    orderSearch,
    setOrderSearch,
    orderStatusFilter,
    setOrderStatusFilter: handleStatusFilterChange,
    isUpdatingStatus: updateStatusMutation.isPending,
    isDeletingOrder: deleteOrderMutation.isPending,
    handleUpdateOrderStatus: (id: string, status: string) =>
      updateStatusMutation.mutateAsync({ id, status }),
    confirmDeleteOrder: () => {
      if (!selectedOrder) return Promise.resolve();
      return deleteOrderMutation.mutateAsync(selectedOrder._id);
    },
  };
}
