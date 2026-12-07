import {
  AlertTriangle,
  Calendar,
  Check,
  CreditCard,
  DollarSign,
  Hash,
  MapPin,
  PackageCheck,
  Store,
  Truck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAdminAuthStore } from '@/features/auth/auth.store';
import { formatCurrencyVnd } from '@/lib/utils';
import { formatVnDateTime } from '@/lib/vn-date';
import { OrderItemsSectionComponent } from '../components/OrderItemsSectionComponent';
import { OrderReturnEvidenceComponent } from '../components/OrderReturnEvidenceComponent';
import { type AdminOrder, ORDER_STATUS_STYLE, STATUS_NEXT_ACTION } from '../order.types';

interface OrderDetailsModalProps {
  isOpen: boolean;
  order: AdminOrder | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: string) => Promise<unknown>;
  onDeleteClick: () => void;
  isUpdating?: boolean;
}

const ACTION_ICONS: Record<string, typeof Check> = {
  'Chờ xác nhận': Check,
  'Chờ lấy hàng': PackageCheck,
  'Đang giao': Truck,
};

export function OrderDetailsModal({
  isOpen,
  order,
  onClose,
  onUpdateStatus,
  onDeleteClick,
  isUpdating = false,
}: OrderDetailsModalProps) {
  const isAdmin = useAdminAuthStore((s) => s.user?.role === 'admin');
  if (!order) return null;

  const action = STATUS_NEXT_ACTION[order.orderStatus];
  const ActionIcon = ACTION_ICONS[order.orderStatus];
  const branchData = order.deliveryBranch || order.branch;
  const methodLower = order.paymentMethod?.toLowerCase() ?? '';
  const streetLower = order.shippingAddress?.streetAddress?.toLowerCase() ?? '';
  const isPickUpAtStore =
    methodLower.includes('cửa hàng') || methodLower.includes('store') || streetLower.includes('chi nhánh');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
        <DialogHeader className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-blue-500/5 to-indigo-600/5 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-sm">
              <Truck size={16} className="text-white" />
            </div>
            <div>
              <DialogTitle className="font-black text-slate-800 dark:text-white text-sm uppercase tracking-tight">
                Chi tiết hóa đơn (Admin)
              </DialogTitle>
              <span className="text-[10px] font-mono text-slate-400 block mt-0.5">Mã ĐH: {order._id}</span>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs text-slate-600 dark:text-slate-300 font-medium">
          <div className="bg-slate-50 dark:bg-slate-950/40 rounded-xl p-4 flex justify-between items-center border border-slate-100 dark:border-slate-800">
            <span className="font-bold text-slate-500">Trạng thái đơn hiện tại:</span>
            <span className={`px-2.5 py-1.5 rounded-xl border uppercase text-[9px] tracking-wide font-black ${ORDER_STATUS_STYLE[order.orderStatus] ?? ORDER_STATUS_STYLE['Chờ xác nhận']}`}>
              {order.orderStatus || 'Chờ xác nhận'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 bg-blue-50/30 dark:bg-blue-950/10 p-4 rounded-xl border border-blue-100/70 dark:border-blue-900/40 sm:col-span-2">
              <h4 className="text-xs font-black text-blue-800 dark:text-blue-400 uppercase flex items-center gap-1.5 border-b border-blue-100/50 dark:border-blue-900/30 pb-1.5">
                <Store size={14} className="text-blue-600 dark:text-blue-400" />
                Chi nhánh chịu trách nhiệm xuất kho / Giao hàng
              </h4>
              {branchData ? (
                <div className="space-y-1">
                  <p className="font-bold text-slate-800 dark:text-white text-sm">{branchData.name || 'Hệ thống Di Động Việt'}</p>
                  <p><span className="text-slate-400">Địa chỉ:</span> {branchData.address || 'Chưa cập nhật'}</p>
                  {branchData.phone && <p><span className="text-slate-400">Hotline:</span> {branchData.phone}</p>}
                </div>
              ) : (
                <p className="text-slate-400 italic">Đơn hàng chưa được điều phối cho chi nhánh cụ thể.</p>
              )}
            </div>

            <div className="space-y-2 bg-slate-50/50 dark:bg-slate-950/20 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-black text-slate-800 dark:text-white uppercase flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                {isPickUpAtStore ? <Store size={14} className="text-didongviet-red" /> : <MapPin size={14} className="text-didongviet-red" />}
                {isPickUpAtStore ? 'Điểm hẹn nhận hàng' : 'Địa chỉ nhận hàng'}
              </h4>
              <div className="space-y-1">
                <p className="font-bold text-slate-800 dark:text-white text-sm">{order.shippingAddress?.fullName}</p>
                <p><span className="text-slate-400">SĐT:</span> {order.shippingAddress?.phone}</p>
                <p className="leading-relaxed">
                  {order.shippingAddress?.streetAddress}, {order.shippingAddress?.ward}, {order.shippingAddress?.district}, {order.shippingAddress?.province}
                </p>
              </div>
            </div>

            <div className="space-y-2 bg-slate-50/50 dark:bg-slate-950/20 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-black text-slate-800 dark:text-white uppercase flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                <CreditCard size={14} className="text-didongviet-red" />
                Thông tin thanh toán
              </h4>
              <div className="space-y-1">
                <p><span className="text-slate-400">Hình thức:</span> <strong className="text-slate-800 dark:text-white">{order.paymentMethod}</strong></p>
                <p>
                  <span className="text-slate-400">Trạng thái:</span>{' '}
                  <span className={`font-bold ${order.isPaid ? 'text-green-600' : 'text-amber-500'}`}>
                    {order.isPaid ? 'Đã thanh toán thành công' : 'Chờ thanh toán'}
                  </span>
                </p>
                {order.paidAt && <p><span className="text-slate-400">Thời gian:</span> {formatVnDateTime(order.paidAt)}</p>}
              </div>
            </div>
          </div>

          <OrderItemsSectionComponent items={order.orderItems ?? []} />

          {order.ghnOrderCode && (
            <div className="bg-emerald-50 dark:bg-emerald-950/20 rounded-xl p-4 border border-emerald-200 dark:border-emerald-900/80 font-semibold space-y-1.5">
              <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1.5"><Hash size={12} /> Mã vận đơn GHN:</span>
                <span className="font-mono font-black text-sm">{order.ghnOrderCode}</span>
              </div>
              {order.ghnExpectedDeliveryTime && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Dự kiến giao hàng:</span>
                  <span className="font-mono">{formatVnDateTime(order.ghnExpectedDeliveryTime)}</span>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            <h4 className="text-xs font-black text-slate-800 dark:text-white uppercase flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-1.5">
              <DollarSign size={14} className="text-didongviet-red" /> Chi tiết tài chính thực thu
            </h4>
            <div className="bg-slate-50 dark:bg-slate-950/40 rounded-xl p-4 border border-slate-100 dark:border-slate-800 font-semibold space-y-1.5">
              <div className="flex justify-between text-slate-500">
                <span>Tổng tiền hàng gốc:</span>
                <span className="font-mono">{formatCurrencyVnd(order.itemsPrice || 0)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Phí vận chuyển:</span>
                <span className="font-mono">{order.shippingPrice > 0 ? `+${formatCurrencyVnd(order.shippingPrice)}` : formatCurrencyVnd(0)}</span>
              </div>
              {(order.discountDMember ?? 0) > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Giảm giá DMember:</span>
                  <span className="font-mono">-{formatCurrencyVnd(order.discountDMember ?? 0)}</span>
                </div>
              )}
              {(order.discountVoucher ?? 0) > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Mã giảm giá (Voucher):</span>
                  <span className="font-mono">-{formatCurrencyVnd(order.discountVoucher ?? 0)}</span>
                </div>
              )}
              {(order.tradeInBonus ?? 0) > 0 && (
                <div className="flex justify-between text-blue-600">
                  <span>Trợ giá Thu cũ đổi mới:</span>
                  <span className="font-mono">-{formatCurrencyVnd(order.tradeInBonus ?? 0)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2 font-black text-sm">
                <span className="text-slate-800 dark:text-white uppercase">Tổng doanh thu:</span>
                <span className="font-mono text-didongviet-red text-base">{formatCurrencyVnd(order.totalPrice || 0)}</span>
              </div>
            </div>
          </div>

          {order.createdAt && (
            <div className="bg-white dark:bg-slate-950/20 rounded-xl p-3 border border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 space-y-1 font-bold">
              <div className="flex items-center gap-1.5 text-slate-500 uppercase mb-1">
                <Calendar size={12} className="text-didongviet-red" /> Dấu mốc thời gian
              </div>
              <div className="flex justify-between"><span>Tạo đơn:</span><span className="text-slate-600 dark:text-slate-300">{formatVnDateTime(order.createdAt)}</span></div>
              {order.paidAt && <div className="flex justify-between"><span>Thanh toán:</span><span className="text-slate-600 dark:text-slate-300">{formatVnDateTime(order.paidAt)}</span></div>}
              {order.deliveredAt && <div className="flex justify-between"><span>Giao vận:</span><span className="text-slate-600 dark:text-slate-300">{formatVnDateTime(order.deliveredAt)}</span></div>}
              {order.isReceived && order.receivedAt && <div className="flex justify-between text-emerald-600"><span>Khách nhận máy:</span><span>{formatVnDateTime(order.receivedAt)}</span></div>}
            </div>
          )}

          <OrderReturnEvidenceComponent order={order} />
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3 justify-between items-center bg-slate-50/50 dark:bg-slate-900/60 flex-shrink-0">
          {isAdmin ? (
            <button
              type="button"
              onClick={onDeleteClick}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-500 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all cursor-pointer bg-transparent"
            >
              <AlertTriangle size={13} /> Xóa đơn hàng
            </button>
          ) : (
            <div />
          )}

          <div className="flex gap-2.5">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-xl h-9 text-xs font-bold">
              Đóng
            </Button>
            {action && ActionIcon && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void onUpdateStatus(order._id, action.nextStatus)}
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-teal-600 hover:to-emerald-700 rounded-xl transition-all shadow-sm cursor-pointer border-none disabled:opacity-60"
              >
                <ActionIcon size={14} />
                <span>{action.modalLabel}</span>
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
