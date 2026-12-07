import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Eye,
  EyeOff,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrencyVnd, resolveImageUrl } from '@/lib/utils';
import type { Branch, Product } from '@/types';

interface ProductTableComponentProps {
  products: Product[];
  loading: boolean;
  currentPage: number;
  totalPages: number;
  totalProducts: number;
  onPageChange: (page: number) => void;
  onToggleStatus: (id: string) => void;
  onEditClick: (product: Product) => void;
  onDeleteClick: (product: Product) => void;
  currentUserRole?: string;
  selectedBranchId?: string;
  branches?: Branch[];
}

export function ProductTableComponent({
  products,
  loading,
  currentPage,
  totalPages,
  totalProducts,
  onPageChange,
  onToggleStatus,
  onEditClick,
  onDeleteClick,
  currentUserRole,
  selectedBranchId = '',
  branches = [],
}: ProductTableComponentProps) {
  const selectedBranchName = selectedBranchId
    ? branches.find((b) => b._id === selectedBranchId)?.name || 'Chi nhánh'
    : null;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-didongviet-red border-t-transparent" />
        <span className="text-xs text-slate-400 mt-2 font-medium">
          Đang tải danh mục sản phẩm...
        </span>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 text-slate-400">
        <FolderOpen size={48} className="text-slate-300 mb-2" />
        <p className="text-sm font-semibold">Không có sản phẩm nào trong cửa hàng.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-50/50 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
              <th className="py-4 px-6">Sản phẩm</th>
              <th className="py-4 px-6">Thương hiệu</th>
              <th className="py-4 px-6">Giá (Khoảng)</th>
              <th className="py-4 px-6">
                {selectedBranchName ? (
                  <span className="flex items-center gap-1">
                    Tồn kho <span className="text-didongviet-red">({selectedBranchName})</span>
                  </span>
                ) : (
                  'Tổng tồn kho'
                )}
              </th>
              <th className="py-4 px-6">Trạng thái</th>
              <th className="py-4 px-6 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100/70 dark:divide-slate-800/70 text-sm text-slate-700 dark:text-slate-300">
            {products.map((p) => {
              const minP = p.priceRange?.min ?? 0;
              const maxP = p.priceRange?.max ?? 0;
              const stock = p.totalStock ?? 0;
              const thumbUrl = resolveImageUrl(p.imageUrl || p.images?.[0]?.url);

              return (
                <tr
                  key={p._id}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-4 px-6 flex items-center gap-3 min-w-[280px]">
                    <div className="h-12 w-12 rounded-lg border border-slate-100 overflow-hidden bg-slate-50 flex items-center justify-center p-1 flex-shrink-0">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={p.name}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <FolderOpen size={18} className="text-slate-300" />
                      )}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block leading-tight">
                        {p.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                        {p._id}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-semibold text-slate-600 dark:text-slate-400">
                    {p.brand || '—'}
                  </td>
                  <td className="py-4 px-6 font-bold text-didongviet-red">
                    {minP === maxP
                      ? formatCurrencyVnd(minP)
                      : `${formatCurrencyVnd(minP)} - ${formatCurrencyVnd(maxP)}`}
                  </td>
                  <td className="py-4 px-6 font-bold text-slate-800 dark:text-slate-200">
                    {stock} SP
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`flex items-center gap-1.5 text-xs font-semibold ${
                        p.isActive ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          p.isActive ? 'bg-emerald-600' : 'bg-slate-400'
                        }`}
                      />
                      <span>{p.isActive ? 'Đang hiển thị' : 'Đã ẩn'}</span>
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right space-x-1.5 whitespace-nowrap">
                    <Button
                      type="button"
                      onClick={() => onToggleStatus(p._id)}
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 border-slate-200 cursor-pointer"
                      title={p.isActive ? 'Ẩn sản phẩm' : 'Hiện sản phẩm'}
                    >
                      {p.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => onEditClick(p)}
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 hover:text-blue-600 hover:bg-blue-50 border-slate-200 cursor-pointer"
                      title="Chỉnh sửa"
                    >
                      <Edit size={14} />
                    </Button>
                    {currentUserRole === 'admin' && (
                      <Button
                        type="button"
                        onClick={() => onDeleteClick(p)}
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 hover:text-red-600 hover:bg-red-50 border-slate-200 cursor-pointer"
                        title="Xóa vĩnh viễn"
                      >
                        <Trash2 size={14} />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
        <span>
          Tổng cộng <strong className="text-slate-800 dark:text-white">{totalProducts}</strong> sản phẩm
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-8 w-8 p-0 cursor-pointer"
          >
            <ChevronLeft size={14} />
          </Button>
          <span className="font-semibold">
            Trang {currentPage} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-8 w-8 p-0 cursor-pointer"
          >
            <ChevronRight size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}
