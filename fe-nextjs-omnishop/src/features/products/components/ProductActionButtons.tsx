'use client';

import { Loader2, ShoppingBag, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ProductActionButtonsProps {
  currentVariantStock: number;
  cartQty: number;
  setCartQty: (qty: number) => void;
  isAddingToCart: boolean;
  isBuyingNow: boolean;
  handleAddToCart: () => Promise<boolean>;
  handleBuyNow: () => Promise<void>;
}

export default function ProductActionButtons({
  currentVariantStock,
  cartQty,
  setCartQty,
  isAddingToCart,
  isBuyingNow,
  handleAddToCart,
  handleBuyNow,
}: ProductActionButtonsProps) {
  return (
    <div className='pt-2 border-t border-slate-100 space-y-3'>
      <div className='flex items-center gap-3'>
        <div className='flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white shadow-3xs'>
          <button
            disabled={cartQty <= 1}
            onClick={() => setCartQty(cartQty - 1)}
            className='px-3 py-2 font-bold hover:bg-slate-50 border-none bg-transparent cursor-pointer disabled:opacity-50 text-slate-800 text-xs transition-colors'
          >
            -
          </button>
          <span className='px-3 py-1.5 text-xs font-black text-slate-800 text-center border-x border-slate-100 min-w-[24px]'>
            {cartQty}
          </span>
          <button
            disabled={cartQty >= currentVariantStock}
            onClick={() => setCartQty(cartQty + 1)}
            className='px-3 py-2 font-bold hover:bg-slate-50 border-none bg-transparent cursor-pointer disabled:opacity-50 text-slate-800 text-xs transition-colors'
          >
            +
          </button>
        </div>

        <span className='text-[10px] font-semibold text-gray-500'>
          {currentVariantStock > 0 ? (
            <span>
              Tồn kho: <strong className='text-emerald-600 font-black'>{currentVariantStock} máy</strong>
            </span>
          ) : (
            <span className='text-red-500 font-black'>Hết hàng tạm thời</span>
          )}
        </span>
      </div>

      <div className='flex flex-col gap-2.5'>
        <div className='flex gap-2.5'>
          <Button
            disabled={currentVariantStock <= 0 || isAddingToCart}
            variant='outline'
            className='flex-1 border-primary text-primary hover:bg-red-50 rounded-xl font-bold cursor-pointer text-[11px] flex items-center justify-center gap-2 transition-all hover:scale-[1.005] h-12 shadow-3xs'
            onClick={handleAddToCart}
          >
            {isAddingToCart ? (
              <Loader2 size={16} className='animate-spin' />
            ) : (
              <ShoppingCart size={16} className='shrink-0' />
            )}
            <span className='font-black uppercase tracking-wide'>Thêm giỏ hàng</span>
          </Button>

          <Button
            disabled={currentVariantStock <= 0 || isBuyingNow}
            className='flex-[1.5] bg-primary hover:bg-red-700 text-white rounded-xl font-bold border-none shadow-md cursor-pointer text-[11px] flex items-center justify-center gap-2 group transition-all hover:scale-[1.005] disabled:opacity-70 h-12'
            onClick={handleBuyNow}
          >
            {isBuyingNow ? (
              <Loader2 size={16} className='animate-spin' />
            ) : (
              <ShoppingBag size={16} className='group-hover:animate-bounce shrink-0' />
            )}
            <span className='font-black uppercase tracking-wide'>MUA NGAY</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
