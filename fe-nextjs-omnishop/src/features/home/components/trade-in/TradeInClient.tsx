'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Info } from 'lucide-react';
import type { Product } from '@/types/product';
import TradeInProductGrid from './TradeInProductGrid';
import TradeInFormSection from './TradeInFormSection';

interface TradeInClientProps {
  initialProducts: Product[];
}

function getEffectivePrice(product: Product): number {
  const minPrice = product.priceRange?.min || 0;
  const activeVariant = product.variants?.[0];
  return Number(activeVariant?.salePrice ?? activeVariant?.price ?? minPrice);
}

export default function TradeInClient({ initialProducts }: TradeInClientProps) {
  const [priceSort, setPriceSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');
  const [priceRange, setPriceRange] = useState<'all' | 'under_10m' | '10m_20m' | 'over_20m'>('all');

  const filteredProducts = useMemo(() => {
    let result = [...initialProducts];

    if (priceRange !== 'all') {
      result = result.filter((p) => {
        const salePrice = getEffectivePrice(p);
        if (priceRange === 'under_10m') return salePrice < 10_000_000;
        if (priceRange === '10m_20m') return salePrice >= 10_000_000 && salePrice <= 20_000_000;
        if (priceRange === 'over_20m') return salePrice > 20_000_000;
        return true;
      });
    }

    if (priceSort === 'price_asc') {
      result.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    } else if (priceSort === 'price_desc') {
      result.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }

    return result;
  }, [initialProducts, priceSort, priceRange]);

  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700 pb-16'>
      <nav className='bg-white border-b border-slate-100 py-2.5 shadow-xs'>
        <div className='max-w-[1400px] mx-auto px-[30px] flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold'>
          <Link href='/' className='hover:text-primary transition-colors'>
            Trang chủ
          </Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold'>Thu cũ đổi mới</span>
        </div>
      </nav>

      <div className='max-w-[1400px] mx-auto px-[30px] pt-6'>
        <div className='w-full rounded-2xl overflow-hidden shadow-sm aspect-[3/1] sm:aspect-[4.5/1] bg-slate-200 relative'>
          <img
            src='https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1400&q=80'
            alt='Thu cũ đổi mới OmniShop'
            className='w-full h-full object-cover'
            referrerPolicy='no-referrer'
          />
        </div>
      </div>

      <div className='max-w-[1400px] mx-auto px-[30px] py-8 space-y-8'>
        <div className='flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-xs'>
          <div className='space-y-1'>
            <h1 className='text-sm sm:text-base md:text-lg font-black text-slate-800 uppercase tracking-tight flex items-center gap-2'>
              <span className='w-2 h-5 bg-primary rounded-full inline-block' />
              THU CŨ ĐỔI MỚI - TRỢ GIÁ KHỦNG ĐẾN 5 TRIỆU
            </h1>
            <p className='text-[10px] text-slate-400 font-semibold'>
              OmniShop độc quyền chính sách Thu cũ đổi mới trợ giá cao nhất thị trường. Thủ tục đơn giản, nhanh chóng chỉ trong 10 phút!
            </p>
          </div>
          <div className='flex items-center gap-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 font-bold px-3 py-1.5 rounded-xl'>
            <Info size={12} className='shrink-0' />
            <span>Chấp nhận thu cả máy xách tay, máy trầy xước không hộp</span>
          </div>
        </div>

        <div className='bg-white border border-slate-100 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs'>
          <div className='flex flex-wrap items-center gap-1.5'>
            <span className='text-[10px] font-black uppercase text-slate-400 mr-2 tracking-wider'>
              Khoảng giá:
            </span>
            {(
              [
                { label: 'Tất cả', value: 'all' },
                { label: 'Dưới 10 triệu', value: 'under_10m' },
                { label: 'Từ 10 - 20 triệu', value: '10m_20m' },
                { label: 'Trên 20 triệu', value: 'over_20m' },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                onClick={() => setPriceRange(item.value)}
                className={`px-3.5 py-1.5 rounded-full text-[10px] font-extrabold cursor-pointer border transition-all ${
                  priceRange === item.value
                    ? 'bg-primary border-primary text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className='flex items-center gap-2.5 shrink-0 self-end md:self-auto'>
            <span className='text-[10px] font-black uppercase text-slate-400 tracking-wider'>
              Sắp xếp:
            </span>
            <select
              value={priceSort}
              onChange={(e) => setPriceSort(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
              className='bg-slate-50 hover:bg-slate-100/80 border border-slate-200 rounded-xl text-[10px] font-bold py-2 px-3 text-slate-700 cursor-pointer focus:outline-hidden transition-colors'
            >
              <option value='newest'>Mới nhất</option>
              <option value='price_asc'>Giá thấp đến cao</option>
              <option value='price_desc'>Giá cao đến thấp</option>
            </select>
          </div>
        </div>

        <TradeInProductGrid products={filteredProducts} />
        <TradeInFormSection />
      </div>
    </div>
  );
}
