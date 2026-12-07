import { useState, useEffect } from 'react';
import { getMyOrders, cancelOrder, confirmOrderReceived, getReviewsByOrderId } from '@/features/orders/actions/orders-actions';
import type { Order } from '@/types/order';

type OrderWithReceipt = Order & { isReceived?: boolean };

export const normalizeOrderStatus = (status?: string) => {
  const statusMap: Record<string, string> = {
    'Đang xử lý': 'Chờ xác nhận',
    'Đã xác nhận': 'Chờ lấy hàng',
    'Đang giao hàng': 'Đang giao',
    'Đã hoàn thành': 'Đã giao',
  };

  return statusMap[status || ''] || status || 'Chờ xác nhận';
};

export const normalizeOrder = (order: OrderWithReceipt): OrderWithReceipt => ({
  ...order,
  orderStatus: normalizeOrderStatus(order.orderStatus),
});

export function useOrders() {
  const [orders, setOrders] = useState<OrderWithReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);
  const [receiveConfirmId, setReceiveConfirmId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithReceipt | null>(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<Set<string>>(new Set());

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const data = await getMyOrders();
      if (data.success) {
        const normalizedOrders = (data.data || []).map(normalizeOrder);
        setOrders(normalizedOrders);

        // Check which orders have reviews (only for delivered orders)
        const deliveredOrders = normalizedOrders.filter((o: OrderWithReceipt) => o.orderStatus === 'Đã giao');
        const reviewedIds = new Set<string>();

        await Promise.all(
          deliveredOrders.map(async (order: OrderWithReceipt) => {
            try {
              const reviewsRes = await getReviewsByOrderId(order._id);
              if (reviewsRes.success && Array.isArray(reviewsRes.data) && reviewsRes.data.length > 0) {
                reviewedIds.add(order._id);
              }
            } catch (e) {
              console.error('Error checking reviews for order:', order._id, e);
            }
          })
        );

        setReviewedOrderIds(reviewedIds);
      }
    } catch (err: unknown) {
      console.error('Lỗi khi tải đơn hàng:', err);
      const message = err instanceof Error ? err.message : 'Lỗi khi tải danh sách đơn hàng';
      setAlert({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(() => fetchOrders());
  }, []);

  useEffect(() => {
    if (alert) {
      const timer = setTimeout(() => setAlert(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [alert]);

  const handleCancel = async (orderId: string) => {
    setSubmittingId(orderId);
    setCancelConfirmId(null);
    try {
      const data = await cancelOrder(orderId);
      if (data.success) {
        setAlert({ type: 'success', message: 'Hủy đơn hàng thành công và hoàn trả kho!' });
        fetchOrders();
      } else {
        setAlert({ type: 'error', message: data.message || 'Không thể hủy đơn hàng này.' });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi kết nối khi gửi yêu cầu hủy đơn.';
      setAlert({ type: 'error', message });
    } finally {
      setSubmittingId(null);
    }
  };

  const handleConfirmReceipt = async (orderId: string) => {
    setSubmittingId(orderId);
    setReceiveConfirmId(null);
    try {
      const data = await confirmOrderReceived(orderId);
      if (data.success) {
        setAlert({ type: 'success', message: 'Xác nhận đã nhận hàng thành công!' });
        fetchOrders();
      } else {
        setAlert({ type: 'error', message: data.message || 'Không thể xác nhận nhận đơn hàng.' });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi kết nối khi xác nhận nhận hàng.';
      setAlert({ type: 'error', message });
    } finally {
      setSubmittingId(null);
    }
  };

  const getFilteredOrders = (tabKey: string) => {
    return tabKey === 'all' ? orders : orders.filter((o) => o.orderStatus === tabKey);
  };

  return {
    orders,
    loading,
    activeTab,
    setActiveTab,
    submittingId,
    alert,
    setAlert,
    cancelConfirmId,
    setCancelConfirmId,
    receiveConfirmId,
    setReceiveConfirmId,
    selectedOrder,
    setSelectedOrder,
    handleCancel,
    handleConfirmReceipt,
    getFilteredOrders,
    fetchOrders,
    reviewedOrderIds,
  };
}
