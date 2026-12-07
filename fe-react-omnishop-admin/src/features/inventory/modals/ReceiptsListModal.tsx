import { ArrowLeft, ArrowRight, Calendar, CornerDownLeft, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatVnDateTime } from '@/lib/vn-date';
import type { StockReceipt } from '../inventory.types';

interface ReceiptsListModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipts: StockReceipt[];
  loading: boolean;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onRequestCancelReceipt: (receiptId: string) => void;
}

export function ReceiptsListModal({
  isOpen,
  onClose,
  receipts,
  loading,
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  onRequestCancelReceipt,
}: ReceiptsListModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden flex flex-col max-h-[85vh]">
        <DialogHeader className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Calendar size={18} className="text-didongviet-red" />
            <span>Lịch Sử Phiếu Nhập Kho</span>
            <span className="px-2 py-0.5 text-xs bg-red-100 dark:bg-red-950/50 text-didongviet-red rounded-full font-semibold border border-red-200 dark:border-red-900">
              {totalCount} phiếu
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="p-6 flex-1 overflow-y-auto min-h-0 bg-slate-50/30 dark:bg-slate-950/20">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <span className="h-8 w-8 animate-spin rounded-full border-4 border-didongviet-red border-t-transparent mb-3" />
              <p className="text-xs text-slate-500 font-semibold animate-pulse">
                Đang tải lịch sử nhập kho...
              </p>
            </div>
          ) : receipts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <CornerDownLeft size={36} className="text-slate-300 mb-2" />
              <h4 className="font-bold text-slate-700 dark:text-slate-200 mb-1 text-sm">
                Chưa có phiếu nhập kho nào
              </h4>
              <p className="text-xs text-slate-400 max-w-xs">
                Các hoạt động nhập kho bổ sung sẽ được lưu vết và hiển thị tại đây.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-slate-400">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 font-bold uppercase text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Mã phiếu</th>
                      <th className="px-4 py-3">Sản phẩm / Biến thể</th>
                      <th className="px-4 py-3">Chi nhánh</th>
                      <th className="px-4 py-3 text-center">Số lượng</th>
                      <th className="px-4 py-3">Người lập</th>
                      <th className="px-4 py-3">Thời gian</th>
                      <th className="px-4 py-3">Ghi chú</th>
                      <th className="px-4 py-3 text-center">Trạng thái</th>
                      <th className="px-4 py-3 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {receipts.map((r) => {
                      const isCancelled = r.status === 'cancelled';
                      return (
                        <tr
                          key={r._id}
                          className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors ${
                            isCancelled ? 'opacity-60' : ''
                          }`}
                        >
                          <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                            {r.receiptNumber}
                          </td>
                          <td className="px-4 py-3">
                            <div className="max-w-[150px]">
                              <p className="font-bold truncate text-slate-800 dark:text-slate-200">
                                {r.product?.name || 'Sản phẩm đã bị xóa'}
                              </p>
                              <p className="text-[10px] text-slate-400 mt-0.5">
                                Biến thể index: {r.variantIndex}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-semibold">
                            {r.branch?.name || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-emerald-600 text-sm">
                            +{r.quantity} máy
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center flex-shrink-0 text-[10px]">
                                <User size={10} />
                              </div>
                              <div className="text-[10px] leading-tight">
                                <p className="font-bold text-slate-700 dark:text-slate-300 truncate max-w-[100px]">
                                  {r.createdBy?.name || 'Hệ thống'}
                                </p>
                                <p className="text-slate-400 truncate max-w-[100px]">
                                  {r.createdBy?.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 font-semibold whitespace-nowrap">
                            {formatVnDateTime(r.receiptDate)}
                          </td>
                          <td className="px-4 py-3 italic text-slate-400 max-w-[120px] truncate" title={r.notes}>
                            {r.notes || 'Không có ghi chú'}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            {isCancelled ? (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700">
                                Đã hủy
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full font-bold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 border border-emerald-200 dark:border-emerald-900">
                                Hoàn thành
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {!isCancelled && (
                              <button
                                type="button"
                                onClick={() => onRequestCancelReceipt(r._id)}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors cursor-pointer border-none bg-transparent"
                                title="Hủy phiếu nhập và giảm tồn kho tương ứng"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between sm:justify-between flex-shrink-0">
          {totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={currentPage <= 1 || loading}
                onClick={() => onPageChange(currentPage - 1)}
                className="h-8 w-8 p-0"
              >
                <ArrowLeft size={14} />
              </Button>
              <span className="text-xs font-semibold text-slate-500">
                Trang {currentPage} / {totalPages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={currentPage >= totalPages || loading}
                onClick={() => onPageChange(currentPage + 1)}
                className="h-8 w-8 p-0"
              >
                <ArrowRight size={14} />
              </Button>
            </div>
          ) : (
            <div />
          )}

          <Button type="button" onClick={onClose} variant="outline" className="text-xs md:text-sm">
            Đóng cửa sổ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
