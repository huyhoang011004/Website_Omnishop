import { BarChart3, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrencyVnd, resolveImageUrl } from '@/lib/utils';
import type { AnalyticsSortBy, BestSellingProductItem } from '../analytics.types';
import { SORT_BY_OPTIONS } from '../hooks/useAnalytics';

interface BestSellingProductsComponentProps {
  products: BestSellingProductItem[];
  totalRevenue: number;
  sortBy: AnalyticsSortBy;
  onSortChange: (sortBy: AnalyticsSortBy) => void;
  loading: boolean;
}

export function BestSellingProductsComponent({
  products,
  totalRevenue,
  sortBy,
  onSortChange,
  loading,
}: BestSellingProductsComponentProps) {
  return (
    <Card className="border-slate-200/50 shadow-sm rounded-2xl">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base font-bold text-slate-800 dark:text-white">
          Sản phẩm bán chạy
        </CardTitle>
        <div className="flex items-center gap-2">
          <BarChart3 size={16} className="text-slate-400" />
          <span className="text-xs text-slate-400 font-semibold">Xếp theo:</span>
          <div className="flex gap-2">
            {SORT_BY_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                onClick={() => onSortChange(option.value)}
                variant={sortBy === option.value ? 'default' : 'outline'}
                size="sm"
                className={`text-xs font-semibold cursor-pointer ${
                  sortBy === option.value
                    ? 'bg-didongviet-red hover:bg-red-700 text-white border-none'
                    : 'hover:text-didongviet-red'
                }`}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-didongviet-red border-t-transparent" />
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950/20 text-slate-400 p-8 text-center">
            <Package size={48} className="text-slate-300 mb-2" />
            <p className="text-sm font-semibold">Chưa có dữ liệu sản phẩm bán chạy.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-2">STT</th>
                  <th className="py-2">Sản phẩm</th>
                  <th className="py-2">Đã bán</th>
                  <th className="py-2">Doanh thu</th>
                  <th className="py-2">Lợi nhuận</th>
                  <th className="py-2">Tỷ lệ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {products.map((product, index) => {
                  const ratio =
                    totalRevenue > 0
                      ? (product.totalRevenue / totalRevenue) * 100
                      : 0;
                  const imgUrl = resolveImageUrl(product.image?.[0]);
                  return (
                    <tr
                      key={product._id ?? index}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 font-bold text-slate-900 dark:text-white">
                        #{index + 1}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt={product.productName || product.name || ''}
                              className="h-12 w-12 rounded-lg object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center">
                              <Package size={20} className="text-slate-300" />
                            </div>
                          )}
                          <span className="font-semibold">
                            {product.productName || product.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 font-bold text-blue-600">{product.totalSold}</td>
                      <td className="py-3 font-bold text-didongviet-red">
                        {formatCurrencyVnd(product.totalRevenue)}
                      </td>
                      <td className="py-3 font-bold text-green-600">
                        {formatCurrencyVnd(product.totalProfit)}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-didongviet-red rounded-full"
                              style={{ width: `${Math.min(100, ratio)}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                            {ratio.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
