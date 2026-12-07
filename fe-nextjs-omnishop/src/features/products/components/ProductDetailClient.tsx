'use client';

import { useRouter } from 'next/navigation';
import { Info, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useProductDetail, type ProductDetailInitialData } from '@/features/products/hooks/useProductDetail';
import ProductBreadcrumb from '@/features/products/components/ProductBreadcrumb';
import ProductGallery from '@/features/products/components/ProductGallery';
import ProductInfo from '@/features/products/components/ProductInfo';
import StoreStock from '@/features/products/components/StoreStock';
import ProductDescription from '@/features/products/components/ProductDescription';
import ProductSpecs from '@/features/products/components/ProductSpecs';
import ProductFAQ from '@/features/products/components/ProductFAQ';
import ProductReviews from '@/features/products/components/ProductReviews';
import ProductNews from '@/features/products/components/ProductNews';
import RelatedProducts from '@/features/products/components/RelatedProducts';

interface ProductDetailClientProps {
  id: string;
  initialData: ProductDetailInitialData;
  enableTradeIn?: boolean;
  storeName?: string;
  hotline?: string;
}

export default function ProductDetailClient({
  id,
  initialData,
  enableTradeIn = false,
  storeName,
  hotline,
}: ProductDetailClientProps) {
  const router = useRouter();
  const {
    product,
    relatedProducts,
    branches,
    loading,
    selectedVariantIdx,
    setSelectedVariantIdx,
    activeImage,
    setActiveImage,
    isLiked,
    setIsLiked,
    isDescExpanded,
    setIsDescExpanded,
    cartQty,
    setCartQty,
    isAddingToCart,
    isBuyingNow,
    alert,
    handleAddToCart,
    handleBuyNow,
  } = useProductDetail(id, initialData);

  if (loading) {
    return (
      <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
        <div className='relative flex items-center justify-center'>
          <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
        </div>
        <p className='mt-3 text-xs font-medium text-slate-500 animate-pulse'>
          Đang tải thông tin sản phẩm...
        </p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8 text-center'>
        <div className='h-12 w-12 rounded-full bg-red-50 text-primary flex items-center justify-center mb-3 border border-red-200'>
          <Info size={22} />
        </div>
        <h2 className='text-sm font-black text-slate-800 uppercase'>Không tìm thấy sản phẩm</h2>
        <p className='text-[10px] text-gray-500 max-w-sm mt-1 mb-4 leading-relaxed'>
          Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.
        </p>
        <Button
          onClick={() => router.push('/')}
          className='bg-primary hover:bg-red-700 text-white py-2.5 px-5 text-xs font-semibold rounded-xl border-none shadow-sm'
        >
          Quay lại Trang chủ
        </Button>
      </div>
    );
  }

  const activeVariant = product.variants?.[selectedVariantIdx];
  const minPrice = product.priceRange?.min || 0;
  const originalPrice = Number(activeVariant?.price ?? minPrice);
  const salePrice = Number(activeVariant?.salePrice ?? originalPrice);
  const percentOff = originalPrice > 0 ? Math.round(((originalPrice - salePrice) / originalPrice) * 100) : 0;

  return (
    <div className='min-h-screen bg-slate-50 font-sans text-slate-700'>
      {alert && (
        <div
          className={`fixed bottom-4 right-4 z-50 p-3 rounded-xl shadow-lg border flex items-center gap-2 animate-in fade-in slide-in-from-bottom-5 duration-300 max-w-sm ${
            alert.type === 'success'
              ? 'bg-green-50/95 border-green-200 text-green-800'
              : 'bg-red-50/95 border-red-200 text-red-800'
          }`}
        >
          {alert.type === 'success' ? (
            <CheckCircle size={16} className='text-green-600 flex-shrink-0' />
          ) : (
            <AlertCircle size={16} className='text-red-600 flex-shrink-0' />
          )}
          <span className='text-[11px] font-semibold'>{alert.message}</span>
        </div>
      )}

      <ProductBreadcrumb product={product} />

      <div className='max-w-[1400px] mx-auto px-[30px] py-5 space-y-6'>
        <section className='bg-white rounded-2xl p-5 md:p-6 border border-slate-100 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-6 relative overflow-hidden'>
          <div className='absolute top-0 left-0 w-48 h-48 bg-red-500/5 rounded-full blur-3xl pointer-events-none' />

          <ProductGallery
            product={product}
            activeImage={activeImage}
            setActiveImage={setActiveImage}
            isLiked={isLiked}
            setIsLiked={setIsLiked}
            percentOff={percentOff}
          />

          <ProductInfo
            product={product}
            selectedVariantIdx={selectedVariantIdx}
            setSelectedVariantIdx={setSelectedVariantIdx}
            setActiveImage={setActiveImage}
            cartQty={cartQty}
            setCartQty={setCartQty}
            isAddingToCart={isAddingToCart}
            isBuyingNow={isBuyingNow}
            handleAddToCart={handleAddToCart}
            handleBuyNow={handleBuyNow}
            enableTradeIn={enableTradeIn}
          />
        </section>

        <StoreStock activeVariant={activeVariant ?? {}} branches={branches} />

        <section className='grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'>
          <ProductDescription
            product={product}
            isDescExpanded={isDescExpanded}
            setIsDescExpanded={setIsDescExpanded}
            enableTradeIn={enableTradeIn}
          />
          <ProductSpecs product={product} />
        </section>

        <section className='grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'>
          <div className='lg:col-span-7'>
            <ProductFAQ
              product={product}
              enableTradeIn={enableTradeIn}
              storeName={storeName}
              hotline={hotline}
            />
          </div>
          <div className='lg:col-span-5'>
            <ProductNews product={product} />
          </div>
        </section>

        <ProductReviews product={product} />

        <RelatedProducts
          productId={product._id}
          title='Sản phẩm tương tự'
          isUsed={false}
          initialProducts={relatedProducts}
        />
        <RelatedProducts productId={product._id} title='Tham khảo hàng cũ' isUsed={true} />
      </div>
    </div>
  );
}
