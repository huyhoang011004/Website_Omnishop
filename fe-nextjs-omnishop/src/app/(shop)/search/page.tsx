'use client';
 
import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, ShoppingBag, Star } from 'lucide-react';
import type { Category, Product } from '@/types/product';
 
const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api/v1';
 
const formatVND = (num: number) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(num);
};
 
function SearchContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
 
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
 
  useEffect(() => {
    async function fetchResults() {
      if (!query.trim()) {
        setProducts([]);
        setLoading(false);
        return;
      }
 
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/products/search?q=${encodeURIComponent(query.trim())}&limit=50`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setProducts(data.data || []);
          }
        }
      } catch (err) {
        console.error('Lỗi khi tải kết quả tìm kiếm:', err);
      } finally {
        setLoading(false);
      }
    }
 
    fetchResults();
  }, [query]);
 
  return (
    <div className='min-h-screen bg-slate-50 font-sans pb-16'>
      {/* 1. BREADCRUMB */}
      <nav className='bg-white border-b border-slate-100 py-2.5 shadow-xs'>
        <div className='max-w-[1400px] mx-auto px-[30px] flex items-center gap-1.5 text-[10px] text-gray-400 font-semibold overflow-x-auto whitespace-nowrap'>
          <Link href='/' className='hover:text-primary transition-colors'>
            Trang chủ
          </Link>
          <ChevronRight size={10} />
          <span className='text-slate-800 font-bold truncate'>
            Kết quả với từ khóa: {query}
          </span>
        </div>
      </nav>
 
      <div className='max-w-[1400px] mx-auto px-[30px] py-6 space-y-6'>
        {/* 2. TIÊU ĐỀ */}
        <div className='bg-white rounded-xl p-4 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs'>
          <div className='space-y-1'>
            <h1 className='text-sm sm:text-base font-black text-slate-800 uppercase tracking-tight'>
              Kết quả tìm kiếm cho: &quot;{query}&quot;
            </h1>
            <p className='text-xs text-slate-400 font-semibold'>
              Tìm thấy {products.length} sản phẩm phù hợp
            </p>
          </div>
        </div>
 
        {/* 3. DANH SÁCH KẾT QUẢ */}
        {loading ? (
          // SKELETON GRID
          <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 animate-pulse'>
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className='bg-white h-[320px] rounded-xl border border-slate-100'
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          // GIỎ HÀNG / KẾT QUẢ TRỐNG
          <div className='bg-white border border-slate-100 rounded-xl py-16 text-center space-y-4 max-w-lg mx-auto shadow-sm'>
            <div className='h-16 w-16 bg-red-50 rounded-full flex items-center justify-center mx-auto text-primary'>
              <ShoppingBag size={32} />
            </div>
            <div className='space-y-1'>
              <h3 className='font-bold text-slate-800 text-sm'>
                Không tìm thấy sản phẩm nào
              </h3>
              <p className='text-xs text-slate-400 font-semibold max-w-[280px] mx-auto leading-relaxed'>
                Rất tiếc, chúng tôi không tìm thấy kết quả phù hợp với từ khóa &quot;{query}&quot;. Vui lòng thử lại với từ khóa khác.
              </p>
            </div>
            <button
              onClick={() => window.location.href = '/'}
              className='px-4 py-2 bg-primary hover:bg-red-700 text-white font-bold text-xs rounded-xl transition cursor-pointer border-none shadow-sm'
            >
              Quay lại trang chủ
            </button>
          </div>
        ) : (
          // LƯỚI SẢN PHẨM
          <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4'>
            {products.map((p) => {
              const variants = p.variants || [];
              const activeVariant = variants[0];
              
              // Tính toán giá cả
              const minPrice = p.priceRange?.min || 0;
              const originalPrice = Number(activeVariant?.price ?? minPrice);
              const salePrice = Number(activeVariant?.salePrice ?? originalPrice);
              const catSlug =
                typeof p.category === 'object' && p.category !== null
                  ? (p.category as Category).slug || 'san-pham'
                  : 'san-pham';
              
              const percentOff = originalPrice > salePrice 
                ? Math.round(((originalPrice - salePrice) / originalPrice) * 100) 
                : 0;
 
              // Nhãn Best Seller
              const isBestSeller = (p.ratingsCount ?? 0) > 100;
 
              return (
                <Link
                  key={p._id}
                  href={`/${catSlug}/${p.slug}`}
                  className='bg-white border border-slate-100 rounded-xl p-3 flex flex-col justify-between space-y-3 hover:shadow-md hover:border-slate-200 transition-all group relative overflow-hidden'
                >
                  {/* BADGES */}
                  <div className='flex items-center justify-between gap-1 w-full relative z-10'>
                    <span className='px-1.5 py-0.5 border border-red-200 text-primary text-[8px] sm:text-[9px] font-bold rounded bg-white'>
                      Chính hãng 100%
                    </span>
                    {percentOff > 0 && (
                      <span className='px-1 py-0.5 bg-primary text-white text-[8px] sm:text-[9px] font-black rounded flex items-center gap-0.5'>
                        ↓{percentOff}%
                      </span>
                    )}
                  </div>
 
                  {/* THƯƠNG HIỆU */}
                  <div className='flex flex-col items-center justify-center py-1 border-b border-slate-100/50 mb-1'>
                    <div className='flex flex-col items-center justify-center opacity-85'>
                      <span className='text-[8px] font-black text-slate-600 tracking-wider uppercase leading-none'>{p.brand || 'CHÍNH HÃNG'}</span>
                      <span className='text-[6px] text-slate-400 font-bold uppercase tracking-tight mt-0.5'>
                        Official Partner
                      </span>
                    </div>
                  </div>
 
                  {/* HÌNH ẢNH */}
                  <div className='h-32 w-full rounded-lg bg-slate-50 overflow-hidden flex items-center justify-center p-2 group-hover:scale-105 transition-transform relative'>
                    <img
                      src={p.imageUrl || p.images?.[0]?.url || '/placeholder-product.png'}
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
 
                  {/* THÔNG TIN SẢN PHẨM */}
                  <div className='space-y-1 flex-1'>
                    <span className='text-[9px] text-slate-400 font-bold block uppercase'>
                      {p.brand || 'OMNISHOP'}
                    </span>
                    <h3 className='font-bold text-slate-800 text-[11px] sm:text-xs block line-clamp-2 h-8 sm:h-9 leading-snug hover:text-primary transition-colors'>
                      {p.name}
                    </h3>
 
                    <div className='flex items-center gap-1 text-[9px] text-amber-500 font-semibold'>
                      <Star size={9} className='fill-amber-500 text-amber-500' />
                      <span>{p.ratingsAverage || 5}</span>
                      <span className='text-slate-400'>({p.ratingsCount || 0})</span>
                    </div>
                  </div>
 
                  {/* GIÁ CẢ */}
                  <div className='space-y-1.5 pt-1.5 border-t border-slate-100'>
                    <div className='flex flex-col justify-start items-start'>
                      <span className='text-xs sm:text-sm font-extrabold text-primary leading-tight'>
                        {formatVND(salePrice)}
                      </span>
                      {percentOff > 0 ? (
                        <span className='text-[10px] font-bold text-slate-400 line-through leading-tight'>
                          {formatVND(originalPrice)}
                        </span>
                      ) : (
                        <span className='text-[10px] text-transparent leading-tight select-none'>
                          Placeholder
                        </span>
                      )}
                    </div>
 
                    <span className='inline-block text-[8px] font-extrabold text-purple-600 bg-purple-50 border border-purple-100 px-1 py-0.5 rounded uppercase'>
                      Ưu đãi thành viên
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
 
export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-slate-50 flex items-center justify-center p-4'>
          <div className='flex flex-col items-center gap-2'>
            <div className='w-8 h-8 rounded-full border border-primary border-t-transparent animate-spin' />
            <p className='text-xs text-slate-400 font-bold animate-pulse'>Đang tải kết quả tìm kiếm...</p>
          </div>
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
