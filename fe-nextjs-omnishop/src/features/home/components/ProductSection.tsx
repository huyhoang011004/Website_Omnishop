'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, ShoppingBag, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Product } from '@/types/product';
import ProductCard from './ProductCard';

interface ProductSectionProps {
  title: string;
  products: Product[];
  loading?: boolean;
  viewAllLink?: string;
  themeColor?: string;
  tabs?: string[];
}

const PRESET_COLORS: Record<string, string> = {
  red: 'var(--primary)',
  blue: '#2563eb',
  purple: '#9333ea',
  amber: '#f59e0b',
  slate: '#334155',
};

function resolveAccentColor(themeColor?: string): string {
  if (!themeColor) return 'var(--primary)';
  return PRESET_COLORS[themeColor] ?? themeColor;
}

function matchTab(product: Product, tabName: string): boolean {
  if (tabName === 'Xem tất cả' || !tabName) return true;

  const pName = product.name.toLowerCase();
  const pBrand = product.brand?.toLowerCase() || '';
  const tabLower = tabName.trim().toLowerCase();

  if (pBrand === tabLower || pName.includes(tabLower)) {
    return true;
  }

  const keywords = tabLower.split(/\s+/).filter((k) => k.length > 0);
  return keywords.every((kw) => pName.includes(kw) || pBrand.includes(kw));
}

export default function ProductSection({
  title,
  products,
  loading = false,
  viewAllLink = '/search',
  themeColor = 'red',
  tabs,
}: ProductSectionProps) {
  const accentColor = resolveAccentColor(themeColor);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selectedTab, setSelectedTab] = useState(tabs && tabs.length > 0 ? tabs[0] : 'Xem tất cả');
  const activeTab = tabs && tabs.length > 0 ? (tabs.includes(selectedTab) ? selectedTab : tabs[0]) : 'Xem tất cả';

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current;
      const scrollAmount = clientWidth * 0.75;
      scrollRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  const displayProducts = products.filter((p) => matchTab(p, activeTab));

  return (
    <section className='space-y-4'>
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3'>
        <div className='flex items-center gap-2 flex-shrink-0'>
          <div
            className='h-1 w-3.5 rounded-full'
            style={{ backgroundColor: accentColor }}
          />
          <h2 className='text-sm sm:text-base font-black text-slate-800 dark:text-white uppercase tracking-tight'>
            {title}
          </h2>
        </div>

        {tabs && tabs.length > 0 ? (
          <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0'>
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`px-3 py-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === tab
                    ? 'border-primary bg-red-50 text-primary dark:bg-red-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        ) : (
          <Button
            asChild
            variant='ghost'
            size='sm'
            className='text-[10px] text-slate-500 dark:text-slate-400 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer h-7'
          >
            <Link href={viewAllLink} className='flex items-center gap-1'>
              <span>Xem tất cả</span>
              <ArrowRight size={11} />
            </Link>
          </Button>
        )}
      </div>

      {loading ? (
        <div className='flex overflow-x-auto gap-3 pb-3 animate-pulse no-scrollbar'>
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className='bg-white dark:bg-slate-900 h-[260px] w-[160px] sm:w-[210px] shrink-0 rounded-xl border border-slate-100 dark:border-slate-800'
            />
          ))}
        </div>
      ) : displayProducts.length === 0 ? (
        <div className='text-center py-10 text-gray-400 border border-dashed border-gray-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 w-full'>
          <ShoppingBag size={30} className='mx-auto text-gray-300 mb-2' />
          <p className='text-[11px] font-semibold'>Không tìm thấy sản phẩm phù hợp ở mục này.</p>
        </div>
      ) : (
        <div className='relative group/slider'>
          <button
            onClick={() => scroll('left')}
            className='absolute left-[-14px] top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-white dark:bg-slate-800 shadow-md border border-slate-100 dark:border-slate-750 flex items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-all opacity-0 group-hover/slider:opacity-100 hover:scale-110 shadow-slate-200 dark:shadow-none'
          >
            <ChevronLeft size={16} className='text-slate-600 dark:text-slate-300' />
          </button>

          <div
            ref={scrollRef}
            className='flex overflow-x-auto gap-3 pb-3 scrollbar-thin scroll-smooth snap-x snap-mandatory pr-2'
          >
            {displayProducts.map((p) => (
              <ProductCard key={p._id} product={p} hoverColorClass='hover:text-primary' />
            ))}
          </div>

          <button
            onClick={() => scroll('right')}
            className='absolute right-[-14px] top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-white dark:bg-slate-800 shadow-md border border-slate-100 dark:border-slate-750 flex items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-all opacity-0 group-hover/slider:opacity-100 hover:scale-110 shadow-slate-200 dark:shadow-none'
          >
            <ChevronRight size={16} className='text-slate-600 dark:text-slate-300' />
          </button>
        </div>
      )}
    </section>
  );
}
