import Link from 'next/link';
import { Star } from 'lucide-react';
import type { Category, Product } from '@/types/product';

interface ProductCardProps {
  product: Product;
  hoverColorClass: string;
}

const formatVND = (num: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);

export default function ProductCard({ product: p, hoverColorClass }: ProductCardProps) {
  const minPrice = p.priceRange?.min || 0;
  const activeVariant = p.variants?.[0];
  const originalPrice = Number(activeVariant?.price ?? minPrice);
  const salePrice = Number(activeVariant?.salePrice ?? originalPrice);
  const percentOff = originalPrice > 0 ? Math.round(((originalPrice - salePrice) / originalPrice) * 100) : 0;

  const categorySlug =
    typeof p.category === 'object' && p.category !== null
      ? (p.category as Category).slug || 'san-pham'
      : 'san-pham';

  const isBestSeller = (p.ratingsCount ?? 0) > 100;

  return (
    <Link
      href={`/${categorySlug}/${p.slug}`}
      className='w-[160px] sm:w-[210px] shrink-0 snap-start bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-xl p-3 flex flex-col justify-between space-y-2 hover:shadow-md hover:border-slate-200 dark:hover:border-slate-700 transition-all group relative overflow-hidden'
    >
      {percentOff > 0 && (
        <div className='flex items-center justify-end gap-1 w-full relative z-10'>
          <span className='px-1.5 py-0.5 bg-primary text-white text-[8px] sm:text-[9px] font-black rounded flex items-center gap-0.5'>
            Giảm {percentOff}%
          </span>
        </div>
      )}

      <div className='flex flex-col items-center justify-center py-1 border-b border-slate-100/50 dark:border-slate-800/50 mb-1'>
        <div className='flex flex-col items-center justify-center opacity-85'>
          <span className='text-[8px] font-black text-slate-650 dark:text-slate-350 tracking-wider uppercase leading-none'>
            {p.brand || 'CHÍNH HÃNG'}
          </span>
          <span className='text-[6px] text-slate-400 font-bold uppercase tracking-tight mt-0.5'>
            Official Partner
          </span>
        </div>
      </div>

      <div className='h-28 w-full rounded-lg bg-slate-50 dark:bg-slate-950 overflow-hidden flex items-center justify-center p-2 group-hover:scale-105 transition-transform relative'>
        <img
          src={p.imageUrl || '/placeholder-product.png'}
          alt={p.name}
          className='h-full w-full object-contain'
          referrerPolicy='no-referrer'
        />
        {isBestSeller && (
          <div className='absolute bottom-1 left-1 bg-primary text-white text-[7px] font-black px-1.5 py-0.5 rounded shadow uppercase tracking-wide'>
            BEST SELLER
          </div>
        )}
      </div>

      <div className='space-y-1'>
        <span className='text-[9px] text-slate-450 dark:text-slate-500 font-bold block uppercase'>
          {p.brand || 'OMNISHOP'}
        </span>
        <span
          className={`font-bold text-slate-800 dark:text-white text-[11px] sm:text-xs block line-clamp-2 h-8 sm:h-9 leading-snug ${hoverColorClass} transition-colors`}
        >
          {p.name}
        </span>

        <div className='flex items-center gap-1 text-[9px] text-amber-500 font-semibold'>
          <Star size={9} className='fill-amber-500 text-amber-500' />
          <span>{p.ratingsAverage || 5}</span>
          <span className='text-slate-400 dark:text-slate-500'>({p.ratingsCount || 0})</span>
        </div>
      </div>

      <div className='space-y-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800/80'>
        <div className='flex flex-col justify-start items-start'>
          <span className='text-xs sm:text-sm font-extrabold text-primary leading-tight'>
            {formatVND(salePrice)}
          </span>
          {percentOff > 0 ? (
            <span className='text-[10px] font-bold text-slate-400 line-through leading-tight'>
              {formatVND(originalPrice)}
            </span>
          ) : (
            <span className='text-[10px] text-transparent leading-tight select-none'>Placeholder</span>
          )}
        </div>

        <span className='inline-block text-[8px] font-extrabold text-purple-600 bg-purple-50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 px-1 py-0.5 rounded uppercase'>
          Ưu đãi thành viên
        </span>
      </div>
    </Link>
  );
}
