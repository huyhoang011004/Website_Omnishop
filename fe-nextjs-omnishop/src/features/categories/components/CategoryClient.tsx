'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useCategory, type CategoryInitialData } from '@/features/categories/hooks/useCategory';
import BrandFilters from '@/features/categories/components/BrandFilters';
import SortBar from '@/features/categories/components/SortBar';
import ProductGrid from '@/features/categories/components/ProductGrid';
import SeoContent from '@/features/categories/components/SeoContent';
import FaqSection from '@/features/categories/components/FaqSection';

interface CategoryClientProps {
  slug: string;
  initialData: CategoryInitialData;
}

export default function CategoryClient({ slug, initialData }: CategoryClientProps) {
  const {
    category,
    products,
    loading,
    loadingMore,
    brandFilter,
    priceSort,
    currentPage,
    totalPages,
    totalProducts,
    availableBrands,
    showFullSeo,
    setShowFullSeo,
    openFaqIndex,
    limitPerPage,
    handleBrandChange,
    handleSortChange,
    loadMoreProducts,
    toggleFaq,
    currentSeo,
  } = useCategory(slug, initialData);

  if (loading && currentPage === 1) {
    return (
      <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
        <div className='relative flex items-center justify-center'>
          <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
          <div className='absolute text-[9px] font-bold text-primary uppercase tracking-wider animate-pulse'>
            OS
          </div>
        </div>
        <p className='mt-3 text-xs font-medium text-slate-500 animate-pulse'>
          Đang tải sản phẩm danh mục...
        </p>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700 pb-16'>
      <nav className='bg-white border-b border-slate-100 py-2.5 shadow-xs'>
        <div className='max-w-[1400px] mx-auto px-[30px] flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold'>
          <Link href='/' className='hover:text-primary transition-colors'>
            Trang chủ
          </Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold'>{category?.name || 'Danh mục'}</span>
        </div>
      </nav>

      <div className='max-w-[1400px] mx-auto px-[30px] py-6 space-y-6'>
        <div className='space-y-1.5'>
          <h1 className='text-sm sm:text-base md:text-lg font-black text-slate-800 uppercase tracking-tight'>
            {currentSeo.seoTitle}
          </h1>
          <div className='h-0.5 w-16 bg-primary rounded-full' />
        </div>

        {availableBrands.length > 0 && (
          <BrandFilters
            brandFilter={brandFilter}
            availableBrands={availableBrands}
            onBrandChange={handleBrandChange}
          />
        )}

        <SortBar
          priceSort={priceSort}
          totalProducts={totalProducts}
          onSortChange={handleSortChange}
        />

        <ProductGrid
          products={products}
          totalProducts={totalProducts}
          currentPage={currentPage}
          totalPages={totalPages}
          loadingMore={loadingMore}
          limitPerPage={limitPerPage}
          onLoadMore={loadMoreProducts}
        />

        <SeoContent
          currentSeo={currentSeo}
          showFullSeo={showFullSeo}
          onToggleSeo={() => setShowFullSeo(!showFullSeo)}
        />

        <FaqSection
          faqs={currentSeo.faqs}
          openFaqIndex={openFaqIndex}
          onToggleFaq={toggleFaq}
        />
      </div>
    </div>
  );
}
