import { useState } from 'react';
import { ChevronLeft, ChevronRight, Package, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Branch } from '@/types';
import type { InventoryProduct } from '../inventory.types';
import { InventoryRowComponent } from './InventoryRowComponent';

interface InventoryTableComponentProps {
  products: InventoryProduct[];
  branches: Branch[];
  currentThreshold: number;
  thresholdFilter: number | undefined;
  loading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onOpenUpdateStock: (
    product: InventoryProduct,
    variantIndex: number,
    branchId: string,
    currentStock: number,
  ) => void;
  onOpenCreateReceipt: (
    product: InventoryProduct,
    variantIndex: number,
    branchId: string,
  ) => void;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  selectedBranchFilter?: string;
}

export function InventoryTableComponent({
  products,
  branches,
  currentThreshold,
  thresholdFilter,
  loading,
  isError = false,
  onRetry,
  onOpenUpdateStock,
  onOpenCreateReceipt,
  currentPage,
  totalPages,
  totalItems,
  onPageChange,
  selectedBranchFilter,
}: InventoryTableComponentProps) {
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const toggleRow = (productId: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [productId]: !prev[productId],
    }));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900">
        <span className="h-8 w-8 animate-spin rounded-full border-4 border-didongviet-red border-t-transparent" />
        <p className="text-xs text-slate-400 mt-2 font-medium animate-pulse">
          Đang nạp dữ liệu tồn kho hàng...
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 text-center px-4 gap-3">
        <p className="text-sm font-semibold text-red-500">Không thể tải dữ liệu tồn kho.</p>
        {onRetry && (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw size={14} className="mr-1.5" /> Thử lại
          </Button>
        )}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 text-center px-4">
        <div className="p-4 bg-slate-50 dark:bg-slate-800 text-slate-400 rounded-full mb-4">
          <Package size={40} />
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-1">
          Không tìm thấy sản phẩm cảnh báo
        </h3>
        <p className="text-sm text-slate-400 max-w-sm">
          Tất cả sản phẩm đều có mức tồn kho an toàn hoặc không khớp với bộ lọc hiện tại.
        </p>
      </div>
    );
  }

  const activeThreshold = thresholdFilter ?? currentThreshold;

  return (
    <div className="bg-white dark:bg-slate-900 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm text-slate-500 dark:text-slate-400">
          <thead>
            <tr className="bg-slate-50/50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
              <th className="py-4 px-6 w-10" />
              <th className="py-4 px-6 min-w-[240px]">Sản phẩm</th>
              <th className="py-4 px-6">Danh mục</th>
              <th className="py-4 px-6">Thương hiệu</th>
              <th className="py-4 px-6 text-center">Số biến thể</th>
              <th className="py-4 px-6 text-center">Tổng tồn kho</th>
              <th className="py-4 px-6 text-center">Trạng thái tổng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            {products.map((product) => (
              <InventoryRowComponent
                key={product._id}
                product={product}
                branches={branches}
                activeThreshold={activeThreshold}
                isExpanded={Boolean(expandedRows[product._id])}
                selectedBranchFilter={selectedBranchFilter}
                onToggle={toggleRow}
                onOpenUpdateStock={onOpenUpdateStock}
                onOpenCreateReceipt={onOpenCreateReceipt}
              />
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400 font-medium">
            Trang <strong className="text-slate-700 dark:text-slate-300">{currentPage}</strong> trên{' '}
            <strong className="text-slate-700 dark:text-slate-300">{totalPages}</strong> (Tổng{' '}
            {totalItems} sản phẩm)
          </span>
          <div className="flex gap-1.5">
            <Button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              variant="outline"
              size="sm"
              className="rounded-xl border-slate-200 dark:border-slate-800 cursor-pointer"
            >
              <ChevronLeft size={16} className="mr-1" /> Trước
            </Button>
            <Button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              variant="outline"
              size="sm"
              className="rounded-xl border-slate-200 dark:border-slate-800 cursor-pointer"
            >
              Sau <ChevronRight size={16} className="ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
