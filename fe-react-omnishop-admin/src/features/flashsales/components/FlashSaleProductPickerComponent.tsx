import { useEffect, useState } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Search, Trash2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrencyVnd } from '@/lib/utils';
import type { FlashSaleFormInput } from '../flashsale.schema';
import { flashSaleService } from '../flashsale.service';
import type { ProductSearchItem } from '../flashsale.types';

function resolveOriginalPrice(prod: ProductSearchItem): number {
  const variantPrice = prod.variants?.[0]?.price;
  if (typeof variantPrice === 'number') return variantPrice;
  if (typeof variantPrice === 'string') {
    const parsed = Number(variantPrice);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return prod.price ?? 0;
}

export function FlashSaleProductPickerComponent() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const {
    control,
    register,
    watch,
    formState: { errors },
  } = useFormContext<FlashSaleFormInput>();

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'products',
  });

  const watchedProducts = watch('products') ?? [];

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const productsQuery = useQuery({
    queryKey: ['admin', 'flashsales', 'product-picker', debouncedSearch],
    queryFn: () => flashSaleService.searchProducts(debouncedSearch),
  });

  const searchedProducts = productsQuery.data ?? [];

  const handleAddProduct = (prod: ProductSearchItem) => {
    if (watchedProducts.some((p) => p.product === prod._id)) return;
    const originalPrice = resolveOriginalPrice(prod);
    append({
      product: prod._id,
      name: prod.name,
      originalPrice,
      flashSalePrice: Math.round(originalPrice * 0.9),
      flashSaleStock: 10,
      userLimit: 1,
    });
  };

  return (
    <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">
          Sản phẩm tham gia Flash Sale ({fields.length})
        </h3>
        {errors.products?.message && (
          <p className="text-xs text-red-600 font-medium">{errors.products.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-950/20 space-y-3 h-[380px] flex flex-col">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
            Tìm nhanh sản phẩm
          </span>
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={14}
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Nhập tên sản phẩm cần tìm..."
              className="w-full text-xs font-medium pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 dark:bg-slate-950 focus:border-didongviet-red outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {productsQuery.isLoading ? (
              <div className="text-center py-10">
                <RefreshCw className="animate-spin text-didongviet-red mx-auto" size={18} />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Đang tìm kiếm...
                </span>
              </div>
            ) : searchedProducts.length === 0 ? (
              <p className="text-[10px] text-center text-slate-400 py-10">
                Không tìm thấy sản phẩm nào
              </p>
            ) : (
              searchedProducts.map((prod) => {
                const isAdded = watchedProducts.some((p) => p.product === prod._id);
                return (
                  <div
                    key={prod._id}
                    className="flex justify-between items-center p-2 rounded-xl border border-slate-100 dark:border-slate-800/60 bg-white dark:bg-slate-900/60 text-[10px] hover:border-slate-300"
                  >
                    <div className="truncate max-w-[150px] font-semibold text-slate-800 dark:text-slate-200">
                      {prod.name}
                    </div>
                    <Button
                      type="button"
                      onClick={() => handleAddProduct(prod)}
                      disabled={isAdded}
                      size="sm"
                      className={`py-1 px-2.5 h-7 rounded-lg border-none text-[9px] font-black ${
                        isAdded
                          ? 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                          : 'bg-didongviet-red hover:bg-didongviet-dark-red text-white cursor-pointer'
                      }`}
                    >
                      {isAdded ? 'Đã thêm' : 'Thêm'}
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-2 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 bg-white dark:bg-slate-900 space-y-3 h-[380px] overflow-y-auto">
          {fields.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <Zap size={32} className="stroke-slate-300 mb-2" />
              <p className="text-[11px] font-semibold">Chưa có sản phẩm nào được chọn.</p>
              <p className="text-[9px] text-slate-400">
                Tìm kiếm và chọn sản phẩm ở bảng bên trái để thêm vào Flash Sale.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {fields.map((field, index) => {
                const currentItem = watchedProducts[index];
                const originalPrice = Number(currentItem?.originalPrice ?? field.originalPrice ?? 0);
                const salePrice = Number(currentItem?.flashSalePrice ?? 0);
                const isOverpriced = originalPrice > 0 && salePrice > originalPrice;

                return (
                  <div
                    key={field.id}
                    className="p-3.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3 relative bg-slate-50/20 dark:bg-slate-950/20"
                  >
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label="Xóa sản phẩm"
                      className="absolute top-2 right-2 p-1 text-slate-400 hover:text-didongviet-red hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg border-none bg-transparent cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>

                    <div className="pr-6">
                      <span className="text-[8px] bg-slate-100 dark:bg-slate-800 text-slate-500 font-bold px-1.5 py-0.5 rounded-md">
                        Sản phẩm #{index + 1}
                      </span>
                      <h4 className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate mt-1">
                        {field.name}
                      </h4>
                      <p className="text-[9px] text-slate-400">
                        Giá gốc: {formatCurrencyVnd(originalPrice)}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-500 uppercase flex justify-between gap-1">
                          <span>Giá Flash Sale *</span>
                          {originalPrice > salePrice && (
                            <span className="text-emerald-600 font-bold lowercase truncate">
                              (giảm {formatCurrencyVnd(originalPrice - salePrice)})
                            </span>
                          )}
                          {isOverpriced && (
                            <span className="text-red-500 font-bold lowercase">
                              (cao hơn gốc)
                            </span>
                          )}
                        </label>
                        <input
                          type="number"
                          min={0}
                          {...register(`products.${index}.flashSalePrice`)}
                          className={`w-full text-[10px] font-bold px-2.5 py-1.5 rounded-lg border outline-none ${
                            isOverpriced
                              ? 'border-red-500 focus:border-red-600'
                              : 'border-slate-200 dark:border-slate-800 dark:bg-slate-950 focus:border-didongviet-red'
                          }`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-500 uppercase block">
                          Số lượng sale *
                        </label>
                        <input
                          type="number"
                          min={1}
                          {...register(`products.${index}.flashSaleStock`)}
                          className="w-full text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-didongviet-red"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-500 uppercase block">
                          Giới hạn/User *
                        </label>
                        <input
                          type="number"
                          min={1}
                          {...register(`products.${index}.userLimit`)}
                          className="w-full text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 dark:bg-slate-950 outline-none focus:border-didongviet-red"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
