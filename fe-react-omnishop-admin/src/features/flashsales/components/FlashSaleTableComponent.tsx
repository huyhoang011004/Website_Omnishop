import { Calendar, Clock, Edit2, RefreshCw, Trash2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatVnDate } from '@/lib/vn-date';
import type { FlashSale } from '../flashsale.types';

interface FlashSaleTableComponentProps {
  flashSales: FlashSale[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  currentPage: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onEdit: (id: string) => void;
  onDelete: (flashSale: FlashSale) => void;
  onToggleStatus: (id: string) => void;
  loadingDetailId: string | null;
  isTogglingStatus: boolean;
}

export function FlashSaleTableComponent({
  flashSales,
  isLoading,
  isError,
  onRetry,
  currentPage,
  totalPages,
  totalCount,
  onPageChange,
  onEdit,
  onDelete,
  onToggleStatus,
  loadingDetailId,
  isTogglingStatus,
}: FlashSaleTableComponentProps) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 space-y-3">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-14 text-center">
        <p className="text-sm font-semibold text-red-600 mb-3">
          Không thể tải danh sách Flash Sale.
        </p>
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
          <RefreshCw size={14} />
          Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 text-[10px] uppercase font-black border-b border-slate-100 dark:border-slate-800">
              <th className="py-3.5 px-4">Tên chiến dịch</th>
              <th className="py-3.5 px-4">Ngày diễn ra</th>
              <th className="py-3.5 px-4">Khung giờ phát</th>
              <th className="py-3.5 px-4 text-center">Thời lượng</th>
              <th className="py-3.5 px-4 text-center">Sản phẩm</th>
              <th className="py-3.5 px-4 text-center">Trạng thái</th>
              <th className="py-3.5 px-4 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
            {flashSales.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-slate-400">
                  <Zap size={36} className="text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-xs">
                    Chưa có chiến dịch Flash Sale nào được thiết lập.
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Nhấp nút bên trên để tạo chiến dịch đầu tiên.
                  </p>
                </td>
              </tr>
            ) : (
              flashSales.map((fs) => (
                <tr
                  key={fs._id}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20 transition-colors"
                >
                  <td className="py-4 px-4">
                    <span className="font-bold text-slate-900 dark:text-white text-xs block">
                      {fs.name}
                    </span>
                    <span className="text-[9px] text-slate-400">ID: {fs._id}</span>
                  </td>

                  <td className="py-4 px-4 text-slate-500 text-[10px] space-y-0.5">
                    <div className="flex items-center gap-1">
                      <Calendar size={10} className="text-slate-400" />
                      <span>Từ: {formatVnDate(fs.startDate)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar size={10} className="text-slate-400" />
                      <span>Đến: {formatVnDate(fs.endDate)}</span>
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    <div className="flex flex-wrap gap-1">
                      {fs.timeSlots?.map((slot) => (
                        <span
                          key={slot}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/30 text-amber-600 border border-amber-200/50 text-[9px] font-mono font-bold"
                        >
                          <Clock size={8} />
                          <span>{slot}:00</span>
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="py-4 px-4 text-center text-slate-600 dark:text-slate-400 font-mono text-[10px]">
                    {fs.duration} phút
                  </td>

                  <td className="py-4 px-4 text-center font-bold text-slate-900 dark:text-white">
                    {fs.products?.length ?? 0}
                  </td>

                  <td className="py-4 px-4 text-center">
                    <button
                      type="button"
                      disabled={isTogglingStatus}
                      onClick={() => onToggleStatus(fs._id)}
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase border cursor-pointer disabled:opacity-60 ${
                        fs.isActive
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {fs.isActive ? 'Đang hoạt động' : 'Tạm dừng'}
                    </button>
                  </td>

                  <td className="py-4 px-4 text-center">
                    <div className="flex justify-center items-center gap-2">
                      <button
                        type="button"
                        disabled={loadingDetailId === fs._id}
                        onClick={() => onEdit(fs._id)}
                        className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-blue-600 border-none bg-transparent cursor-pointer disabled:opacity-50"
                        title="Sửa chiến dịch"
                      >
                        {loadingDetailId === fs._id ? (
                          <RefreshCw size={13} className="animate-spin" />
                        ) : (
                          <Edit2 size={13} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(fs)}
                        className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-didongviet-red border-none bg-transparent cursor-pointer"
                        title="Xóa chiến dịch"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            Hiển thị trang {currentPage}/{totalPages} (Tổng số {totalCount} chiến dịch)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              size="sm"
              className="rounded-lg text-[10px] font-bold py-1 px-3 cursor-pointer"
            >
              Trước
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              size="sm"
              className="rounded-lg text-[10px] font-bold py-1 px-3 cursor-pointer"
            >
              Sau
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
