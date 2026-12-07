import { Card } from '@/components/ui/card';
import { OrderFiltersComponent } from './components/OrderFiltersComponent';
import { OrderHeader } from './components/OrderHeader';
import { OrderTableComponent } from './components/OrderTableComponent';
import { useOrder } from './hooks/useOrder';
import { DeleteOrderModal } from './modals/DeleteOrderModal';
import { OrderDetailsModal } from './modals/OrderDetailsModal';

export function OrdersPage() {
  const {
    filteredOrders,
    page,
    setPage,
    totalPages,
    totalOrders,
    orderLoading,
    isError,
    refetch,
    selectedOrder,
    setSelectedOrder,
    showOrderDetailsModal,
    setShowOrderDetailsModal,
    showDeleteOrderModal,
    setShowDeleteOrderModal,
    orderSearch,
    setOrderSearch,
    orderStatusFilter,
    setOrderStatusFilter,
    isUpdatingStatus,
    isDeletingOrder,
    handleUpdateOrderStatus,
    confirmDeleteOrder,
  } = useOrder();

  return (
    <div className="space-y-6">
      <OrderHeader />

      <Card className="border-slate-200/80 dark:border-slate-800 shadow-sm rounded-2xl overflow-hidden py-0 gap-0">
        <OrderFiltersComponent
          orderSearch={orderSearch}
          setOrderSearch={setOrderSearch}
          orderStatusFilter={orderStatusFilter}
          setOrderStatusFilter={setOrderStatusFilter}
          filteredCount={filteredOrders.length}
          totalCount={totalOrders}
        />

        <OrderTableComponent
          orders={filteredOrders}
          loading={orderLoading}
          isError={isError}
          onRetry={() => void refetch()}
          onViewOrder={(order) => {
            setSelectedOrder(order);
            setShowOrderDetailsModal(true);
          }}
          onUpdateStatus={(id, status) => void handleUpdateOrderStatus(id, status)}
          currentPage={page}
          totalPages={totalPages}
          totalOrders={totalOrders}
          onPageChange={setPage}
        />
      </Card>

      <OrderDetailsModal
        isOpen={showOrderDetailsModal}
        order={selectedOrder}
        onClose={() => setShowOrderDetailsModal(false)}
        onUpdateStatus={handleUpdateOrderStatus}
        onDeleteClick={() => setShowDeleteOrderModal(true)}
        isUpdating={isUpdatingStatus}
      />

      <DeleteOrderModal
        isOpen={showDeleteOrderModal}
        onClose={() => setShowDeleteOrderModal(false)}
        onConfirm={confirmDeleteOrder}
        orderId={selectedOrder?._id ?? ''}
        isPending={isDeletingOrder}
      />
    </div>
  );
}
