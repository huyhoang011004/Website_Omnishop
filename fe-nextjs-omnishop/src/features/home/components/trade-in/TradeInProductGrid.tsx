import Link from 'next/link';
import { Star, ShoppingBag } from 'lucide-react';
import type { Category, Product } from '@/types/product';

interface TradeInProductGridProps {
  products: Product[];
}

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

export default function TradeInProductGrid({ products }: TradeInProductGridProps) {
  if (products.length === 0) {
    return (
      <div className='text-center py-20 text-gray-400 border border-dashed border-gray-200 rounded-2xl bg-white shadow-xs'>
        <ShoppingBag size={42} className='mx-auto text-gray-300 mb-2' />
        <p className='text-xs font-semibold'>
          Không có sản phẩm nào phù hợp với bộ lọc giá hiện tại.
        </p>
      </div>
    );
  }

  return (
    <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'>
      {products.map((p) => {
        const minPrice = p.priceRange?.min || 0;
        const activeVariant = p.variants?.[0];
        const originalPrice = Number(activeVariant?.price ?? minPrice);
        const salePrice = Number(activeVariant?.salePrice ?? originalPrice);
        const percentOff = originalPrice > 0 ? Math.round(((originalPrice - salePrice) / originalPrice) * 100) : 0;
        const categorySlug =
          typeof p.category === 'object' && p.category !== null
            ? (p.category as Category).slug || 'san-pham'
            : 'san-pham';
        const bonus = p.tradeInBonus ?? 0;

        return (
          <Link
            key={p._id}
            href={`/${categorySlug}/${p.slug}`}
            className='bg-white border border-slate-100 rounded-2xl p-3.5 flex flex-col justify-between space-y-3 hover:shadow-md hover:border-blue-400 transition-all group relative overflow-hidden'
          >
            {bonus > 0 && (
              <span className='absolute top-2.5 left-2.5 z-10 px-2 py-0.5 bg-blue-600 text-white text-[8px] sm:text-[9px] font-black rounded shadow-sm uppercase tracking-wide'>
                +{formatVND(bonus)} Trợ Giá
              </span>
            )}

            <div className='space-y-3'>
              <div className='h-32 w-full rounded-xl bg-slate-50 overflow-hidden flex items-center justify-center p-2 group-hover:scale-105 transition-transform relative'>
                <img
                  src={p.imageUrl || '/placeholder-product.png'}
                  alt={p.name}
                  className='h-full w-full object-contain'
                  referrerPolicy='no-referrer'
                />
              </div>

              <div className='space-y-1 pt-1'>
                <span className='text-[9px] text-slate-400 font-bold block uppercase tracking-wide'>
                  {p.brand || 'OMNISHOP'}
                </span>
                <span className='font-bold text-slate-800 text-[11px] sm:text-xs group-hover:text-blue-600 block line-clamp-2 h-8 leading-snug transition-colors'>
                  {p.name}
                </span>

                <div className='flex items-center gap-1 text-[9px] text-amber-500 font-semibold'>
                  <Star size={9} className='fill-amber-500 text-amber-500' />
                  <span>{p.ratingsAverage || 5}</span>
                  <span className='text-slate-400'>({p.ratingsCount || 0})</span>
                </div>
              </div>
            </div>

            <div className='space-y-1.5 pt-2 border-t border-slate-100'>
              <div className='flex flex-col'>
                <span className='text-xs sm:text-sm font-black text-blue-600 leading-tight'>
                  {formatVND(salePrice)}
                </span>
                {percentOff > 0 && (
                  <span className='text-[9px] font-bold text-slate-400 line-through leading-tight'>
                    {formatVND(originalPrice)}
                  </span>
                )}
              </div>

              <div className='bg-blue-50/60 border border-blue-100 rounded-lg p-1.5 space-y-0.5'>
                <span className='text-[8px] text-slate-400 font-bold block uppercase tracking-wider leading-none'>
                  Giá sau trợ giá thu đổi:
                </span>
                <strong className='text-primary text-xs font-black block leading-none pt-0.5'>
                  {formatVND(salePrice - bonus)}
                </strong>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
