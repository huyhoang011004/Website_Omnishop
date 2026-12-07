'use client';

import { Star, Sparkles, RotateCw, Layers, Tag, Gift, Zap, ChevronRight } from 'lucide-react';
import type { Product } from '@/types/product';
import ProductVariantPicker from './ProductVariantPicker';
import ProductActionButtons from './ProductActionButtons';

interface ProductInfoProps {
  product: Product;
  selectedVariantIdx: number;
  setSelectedVariantIdx: (idx: number) => void;
  setActiveImage: (url: string) => void;
  cartQty: number;
  setCartQty: (qty: number) => void;
  isAddingToCart: boolean;
  isBuyingNow: boolean;
  handleAddToCart: () => Promise<boolean>;
  handleBuyNow: () => Promise<void>;
  enableTradeIn?: boolean;
}

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

const PROMOS = [
  { icon: Gift, text: 'Miễn phí đổi trả theo chính sách cửa hàng trong 7 ngày', color: 'text-pink-600 bg-pink-50' },
  { icon: Zap, text: 'Ưu đãi thanh toán trực tuyến qua VNPAY / MoMo', color: 'text-blue-600 bg-blue-50' },
  { icon: Layers, text: 'Ưu đãi đặc quyền thành viên khi mua sắm nhiều sản phẩm', color: 'text-emerald-600 bg-emerald-50' },
];

export default function ProductInfo({
  product,
  selectedVariantIdx,
  setSelectedVariantIdx,
  setActiveImage,
  cartQty,
  setCartQty,
  isAddingToCart,
  isBuyingNow,
  handleAddToCart,
  handleBuyNow,
  enableTradeIn = false,
}: ProductInfoProps) {
  const activeVariant = product.variants?.[selectedVariantIdx];
  const originalPrice = Number(activeVariant?.price ?? product.priceRange?.min ?? 0);
  const salePrice = Number(activeVariant?.salePrice ?? originalPrice);
  const percentOff = originalPrice > 0 ? Math.round(((originalPrice - salePrice) / originalPrice) * 100) : 0;

  const currentVariantStock =
    activeVariant?.inventory?.reduce((sum, inv) => sum + (inv.stock || 0), 0) || 0;

  const discountDMember = product.discountDMember ?? 0;
  const tradeInBonus = product.tradeInBonus ?? 0;

  return (
    <div className='lg:col-span-6 space-y-3 relative z-10 flex flex-col justify-between'>
      <div className='space-y-2'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-[9px] font-black text-primary uppercase tracking-wider'>
            {product.brand || 'CHÍNH HÃNG'}
          </span>
          {product.isUsed && (
            <span className='px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[9px] font-black text-amber-600 uppercase tracking-wider'>
              ĐÃ QUA SỬ DỤNG
            </span>
          )}
        </div>

        <h1 className='text-lg sm:text-xl md:text-2xl font-black text-slate-800 leading-snug tracking-tight'>
          {product.name}
        </h1>

        <div className='flex flex-wrap items-center gap-3 text-[10px] font-semibold text-gray-500'>
          <div className='flex items-center gap-0.5 text-amber-500'>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                size={12}
                className={
                  i < Math.round(product.ratingsAverage || 5)
                    ? 'fill-amber-500 text-amber-500'
                    : 'text-gray-200'
                }
              />
            ))}
            <span className='ml-1 font-bold text-slate-800'>{product.ratingsAverage || 5.0}</span>
            <span className='text-gray-400'>({product.ratingsCount || 0} đánh giá)</span>
          </div>
        </div>
      </div>

      <div className='bg-slate-50 border border-slate-100 rounded-xl p-3 space-y-2 shadow-2xs'>
        <div className='flex items-baseline flex-wrap gap-2'>
          <span className='text-xl sm:text-2xl font-black text-primary'>{formatVND(salePrice)}</span>
          {percentOff > 0 && (
            <span className='text-xs font-bold text-gray-400 line-through'>{formatVND(originalPrice)}</span>
          )}
        </div>

        {discountDMember > 0 && (
          <div className='p-2.5 bg-purple-50/50 border border-purple-100 rounded-lg flex items-center justify-between text-[10px] font-bold text-purple-700'>
            <div className='flex items-center gap-1.5'>
              <Sparkles size={13} className='text-purple-600 animate-pulse' />
              <span>Ưu đãi thành viên</span>
            </div>
            <span className='bg-purple-600 text-white font-black px-1.5 py-0.5 rounded text-[9px] uppercase'>
              Giảm thêm {discountDMember}%
            </span>
          </div>
        )}

        {enableTradeIn && tradeInBonus > 0 && (
          <div className='p-2.5 bg-blue-50/50 border border-blue-100 rounded-lg flex items-center justify-between text-[10px] font-bold text-blue-700'>
            <div className='flex items-center gap-1.5'>
              <RotateCw size={13} className='text-blue-500' />
              <span>Thu cũ đổi mới - Trợ giá khủng</span>
            </div>
            <span className='bg-blue-600 text-white font-black px-1.5 py-0.5 rounded text-[9px] uppercase'>
              +{formatVND(tradeInBonus)}
            </span>
          </div>
        )}
      </div>

      <div className='border border-amber-200 bg-amber-50/40 rounded-xl p-3 space-y-1.5'>
        <div className='flex items-center gap-1.5 mb-2'>
          <Tag size={12} className='text-amber-500' />
          <span className='text-[10px] font-black text-amber-700 uppercase tracking-wider'>
            Khuyến mãi đi kèm
          </span>
        </div>
        {PROMOS.map((promo, idx) => (
          <div key={idx} className='flex items-start gap-2 cursor-pointer group'>
            <span className={`mt-0.5 h-5 w-5 rounded flex items-center justify-center flex-shrink-0 ${promo.color}`}>
              <promo.icon size={11} />
            </span>
            <span className='text-[10px] font-semibold text-slate-700 leading-snug flex-1 translate-y-[5px]'>
              {promo.text}
            </span>
            <ChevronRight
              size={11}
              className='text-slate-300 group-hover:text-amber-500 flex-shrink-0 mt-0.5 transition-colors'
            />
          </div>
        ))}
      </div>

      {product.variants && product.variants.length > 0 && (
        <ProductVariantPicker
          variants={product.variants}
          selectedVariantIdx={selectedVariantIdx}
          setSelectedVariantIdx={setSelectedVariantIdx}
          setActiveImage={setActiveImage}
          preferredKeys={
            typeof product.category === 'object' && product.category !== null
              ? product.category.variantAttributes
              : undefined
          }
        />
      )}

      <ProductActionButtons
        currentVariantStock={currentVariantStock}
        cartQty={cartQty}
        setCartQty={setCartQty}
        isAddingToCart={isAddingToCart}
        isBuyingNow={isBuyingNow}
        handleAddToCart={handleAddToCart}
        handleBuyNow={handleBuyNow}
      />
    </div>
  );
}
