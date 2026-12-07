'use client';

import type { ProductVariant } from '@/types/product';
import { formatVariantLabel } from '@/features/products/utils/variant-attributes';

export interface CartVariantOption extends ProductVariant {
  stock?: number;
}

interface CartVariantSelectorPopoverProps {
  variants: CartVariantOption[];
  currentVariantId: string;
  loading: boolean;
  onSelect: (variantId: string) => void;
  calcVariantStock: (v: CartVariantOption) => number;
  alignRight?: boolean;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

export default function CartVariantSelectorPopover({
  variants,
  currentVariantId,
  loading,
  onSelect,
  calcVariantStock,
  alignRight = false,
}: CartVariantSelectorPopoverProps) {
  return (
    <div
      className={`absolute ${alignRight ? 'right-0' : 'left-0'} mt-1.5 w-64 bg-white border border-slate-100 shadow-xl rounded-xl p-3 z-50 space-y-2 max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150`}
    >
      <div className='text-[9px] font-black text-slate-400 uppercase tracking-wider border-b border-slate-50 pb-1.5'>
        Chọn phân loại khác:
      </div>
      {loading ? (
        <div className='text-center py-4 text-[10px] text-slate-400 flex items-center justify-center gap-1.5'>
          <div className='w-3 h-3 rounded-full border border-primary border-t-transparent animate-spin' />
          Đang tải...
        </div>
      ) : variants.length === 0 ? (
        <div className='text-center py-4 text-[10px] text-slate-400'>Không có phân loại khác</div>
      ) : (
        <div className='space-y-1.5'>
          {variants.map((v) => {
            const vId = v._id || v.id || '';
            const isCurrent = vId === currentVariantId;
            const vStock = calcVariantStock(v);
            const isVarOutOfStock = vStock === 0;
            const priceVal = Number(v.salePrice ?? v.price ?? 0);

            return (
              <button
                key={vId}
                disabled={isCurrent || isVarOutOfStock}
                onClick={() => {
                  if (!isVarOutOfStock && vId) onSelect(vId);
                }}
                className={`w-full flex items-center gap-2 p-1.5 rounded-lg border text-left transition-all text-[10px] ${
                  isCurrent
                    ? 'border-primary bg-red-50/10 text-primary font-bold'
                    : isVarOutOfStock
                      ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed opacity-60'
                      : 'border-slate-100 hover:border-slate-200 text-slate-700 bg-white hover:bg-slate-50 cursor-pointer'
                }`}
              >
                {v.variantImage && (
                  <img
                    src={v.variantImage.startsWith('http') ? v.variantImage : `${API_BASE}${v.variantImage}`}
                    alt={formatVariantLabel(v)}
                    className='w-7 h-7 object-contain rounded bg-slate-50 border border-slate-100 shrink-0'
                  />
                )}
                <div className='flex-1 min-w-0'>
                  <div className='font-semibold truncate'>
                    {formatVariantLabel(v)}
                  </div>
                  <div className='font-mono font-bold text-slate-500 scale-90 origin-left mt-0.5 flex items-center gap-1'>
                    {formatVND(priceVal)}
                    {isVarOutOfStock && <span className='text-red-500 text-[7px] font-black'>- Hết hàng</span>}
                    {!isVarOutOfStock && vStock < 10 && vStock > 0 && (
                      <span className='text-orange-500 text-[7px] font-medium'>Còn {vStock}</span>
                    )}
                  </div>
                </div>
                {isCurrent && (
                  <span className='text-[8px] bg-primary text-white px-1.5 py-0.5 rounded font-black uppercase scale-90 shrink-0'>
                    Đang chọn
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
