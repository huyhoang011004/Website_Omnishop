import { Fragment } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  PlusCircle,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { formatCurrencyVnd, resolveImageUrl } from '@/lib/utils';
import type { Branch } from '@/types';
import { getInventoryBranchId, type InventoryProduct } from '../inventory.types';

interface InventoryRowComponentProps {
  product: InventoryProduct;
  branches: Branch[];
  activeThreshold: number;
  isExpanded: boolean;
  selectedBranchFilter?: string;
  onToggle: (productId: string) => void;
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
}

function getProductThumbnail(product: InventoryProduct): string {
  if (product.imageUrl) return resolveImageUrl(product.imageUrl);
  if (product.thumbnail) return resolveImageUrl(product.thumbnail);
  const thumb = product.images?.find((img) => img.isThumbnail) ?? product.images?.[0];
  return thumb?.url ? resolveImageUrl(thumb.url) : '';
}

function getStockBadge(stock: number, activeThreshold: number) {
  if (stock === 0) {
    return {
      cls: 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20 font-bold',
      Icon: XCircle,
    };
  }
  if (stock <= activeThreshold) {
    return {
      cls: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/20',
      Icon: AlertTriangle,
    };
  }
  return {
    cls: 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20',
    Icon: CheckCircle2,
  };
}

export function InventoryRowComponent({
  product,
  branches,
  activeThreshold,
  isExpanded,
  selectedBranchFilter,
  onToggle,
  onOpenUpdateStock,
  onOpenCreateReceipt,
}: InventoryRowComponentProps) {
  const thumbUrl = getProductThumbnail(product);
  const visibleBranches = branches.filter(
    (b) => !selectedBranchFilter || b._id === selectedBranchFilter,
  );

  let hasOutOfStock = false;
  let hasLowStock = false;
  let totalStock = 0;

  for (const branch of visibleBranches) {
    for (const variant of product.variants ?? []) {
      const invItem = variant.inventory?.find((inv) => getInventoryBranchId(inv.branch) === branch._id);
      const stock = invItem ? invItem.stock : 0;
      totalStock += stock;
      if (stock === 0) hasOutOfStock = true;
      else if (stock <= activeThreshold) hasLowStock = true;
    }
  }

  const categoryName =
    typeof product.category === 'object' && product.category !== null
      ? product.category.name
      : 'Chưa phân loại';

  return (
    <Fragment>
      <tr
        className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer ${
          isExpanded ? 'bg-red-500/[0.02]' : ''
        }`}
        onClick={() => onToggle(product._id)}
      >
        <td className="px-6 py-4 text-center" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => onToggle(product._id)}
            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400 cursor-pointer border-none bg-transparent"
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </td>
        <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-100">
          <div className="flex items-center gap-3">
            {thumbUrl ? (
              <div className="w-12 h-12 rounded-lg border border-slate-100 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-800 flex-shrink-0">
                <img src={thumbUrl} alt={product.name} className="h-full w-full object-contain" />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 flex items-center justify-center flex-shrink-0">
                <Smartphone size={20} />
              </div>
            )}
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100 line-clamp-1 hover:text-didongviet-red">
                {product.name}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 font-mono select-all">ID: {product._id}</p>
            </div>
          </div>
        </td>
        <td className="px-6 py-4">
          <span className="px-2.5 py-1 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-700">
            {categoryName}
          </span>
        </td>
        <td className="px-6 py-4 font-semibold text-slate-700 dark:text-slate-300">{product.brand}</td>
        <td className="px-6 py-4 text-center font-bold text-slate-800 dark:text-slate-200">
          {product.variants?.length ?? 0} bản
        </td>
        <td className="px-6 py-4 text-center font-bold">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${getStockBadge(totalStock, activeThreshold).cls}`}>
            {totalStock} máy
          </span>
        </td>
        <td className="px-6 py-4 text-center">
          {hasOutOfStock ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/20">
              <XCircle size={12} /> Hết hàng
            </span>
          ) : hasLowStock ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20">
              <AlertTriangle size={12} /> Cần bổ sung
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20">
              <CheckCircle2 size={12} /> Đủ hàng
            </span>
          )}
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-slate-50/30 dark:bg-slate-900/30">
          <td colSpan={7} className="px-6 py-4 border-t border-slate-100 dark:border-slate-800">
            <div className="pl-4 border-l-2 border-didongviet-red py-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                Chi tiết phiên bản sản phẩm & Tồn kho tại chi nhánh:
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
                <table className="w-full border-collapse text-left text-xs text-slate-500 dark:text-slate-400">
                  <thead>
                    <tr className="bg-slate-50/80 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 text-slate-400 text-[10px] font-bold uppercase tracking-wider">
                      <th className="py-3 px-4">Phiên bản (RAM/ROM/Màu)</th>
                      <th className="py-3 px-4">Mã SKU</th>
                      <th className="py-3 px-4 text-right">Giá bán</th>
                      {visibleBranches.map((b) => (
                        <th key={b._id} className="py-3 px-4 text-center bg-slate-100/50 dark:bg-slate-900/50 border-x border-slate-100 dark:border-slate-800">
                          {b.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {(product.variants ?? []).map((v, vIdx) => (
                      <tr key={v.sku || vIdx} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/35">
                        <td className="px-4 py-3 text-slate-900 dark:text-slate-100 font-bold">
                          {v.ram ? `${v.ram} / ` : ''}{v.rom ? `${v.rom} / ` : ''}{v.color}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold">{v.sku || 'N/A'}</td>
                        <td className="px-4 py-3 text-right font-bold text-didongviet-red">
                          {v.salePrice ? (
                            <div className="flex flex-col items-end">
                              <span>{formatCurrencyVnd(Number(v.salePrice))}</span>
                              <span className="text-[10px] text-slate-400 line-through font-normal">
                                {formatCurrencyVnd(Number(v.price))}
                              </span>
                            </div>
                          ) : (
                            <span>{formatCurrencyVnd(Number(v.price))}</span>
                          )}
                        </td>
                        {visibleBranches.map((branch) => {
                          const invItem = v.inventory?.find((inv) => getInventoryBranchId(inv.branch) === branch._id);
                          const stock = invItem ? invItem.stock : 0;
                          const { cls, Icon } = getStockBadge(stock, activeThreshold);
                          return (
                            <td key={branch._id} className="px-4 py-3 text-center border-x border-slate-100 dark:border-slate-800">
                              <div className="flex flex-col items-center gap-1.5">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${cls}`}>
                                  <Icon size={11} /> {stock} máy
                                </span>
                                <div className="flex items-center gap-1 opacity-60 hover:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); onOpenUpdateStock(product, vIdx, branch._id, stock); }}
                                    className="p-1 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded cursor-pointer border-none bg-transparent"
                                    title="Điều chỉnh số lượng tồn trực tiếp"
                                  >
                                    <Edit3 size={12} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); onOpenCreateReceipt(product, vIdx, branch._id); }}
                                    className="p-1 text-slate-500 hover:text-didongviet-red hover:bg-red-50 dark:hover:bg-red-950/40 rounded cursor-pointer border-none bg-transparent"
                                    title="Tạo phiếu nhập thêm hàng vào kho"
                                  >
                                    <PlusCircle size={12} />
                                  </button>
                                </div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}
