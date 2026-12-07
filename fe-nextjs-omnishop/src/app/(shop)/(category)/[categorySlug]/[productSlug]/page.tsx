import { Suspense } from 'react';
import type { Metadata } from 'next';
import ProductDetailClient from '@/features/products/components/ProductDetailClient';
import {
  getBranches,
  getCurrentFlashSale,
  getProductByIdOrSlug,
  getRelatedProducts,
} from '@/features/products/services/product.service';
import {
  DEFAULT_PUBLIC_SETTINGS,
  getPublicSettings,
} from '@/features/settings/services/settings.service';
import type { FlashSaleProductItem } from '@/types/common';
import type { ProductVariant } from '@/types/product';

interface ProductDetailPageProps {
  params: Promise<{ categorySlug: string; productSlug: string }>;
}

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { productSlug } = await params;
  const [product, settings] = await Promise.all([
    getProductByIdOrSlug(productSlug),
    getPublicSettings(),
  ]);

  if (!product) {
    return {
      title: `Chi tiết sản phẩm | ${settings.storeName}`,
      description: `Sản phẩm chính hãng giá tốt tại ${settings.storeName}.`,
    };
  }

  return {
    title: `${product.name} | ${settings.storeName}`,
    description:
      product.description?.slice(0, 160) ||
      `Mua ${product.name} chính hãng tại ${settings.storeName} với giá ưu đãi.`,
    openGraph: product.imageUrl ? { images: [{ url: product.imageUrl }] } : undefined,
  };
}

async function ProductDetailServerContent({ id }: { id: string }) {
  const [product, branches, flashSale, settings] = await Promise.all([
    getProductByIdOrSlug(id),
    getBranches(),
    getCurrentFlashSale(),
    getPublicSettings(),
  ]);

  if (product && flashSale?.products) {
    const fsProduct = (flashSale.products as FlashSaleProductItem[]).find((p) => {
      const pId = typeof p.product === 'object' && p.product !== null ? p.product._id : p.product;
      return pId === product._id;
    });
    if (fsProduct?.flashSalePrice && product.variants && product.variants.length > 0) {
      product.variants = product.variants.map((v: ProductVariant) => ({
        ...v,
        salePrice: fsProduct.flashSalePrice,
      }));
    }
  }

  const relatedProducts = product ? await getRelatedProducts(product._id, 10, false) : [];

  return (
    <ProductDetailClient
      id={id}
      enableTradeIn={settings.enableTradeIn}
      storeName={settings.storeName}
      hotline={settings.hotline || DEFAULT_PUBLIC_SETTINGS.hotline}
      initialData={{
        product,
        branches,
        relatedProducts,
      }}
    />
  );
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { productSlug } = await params;

  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
          <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
          <p className='mt-3 text-xs font-medium text-slate-500'>Đang tải thông tin sản phẩm...</p>
        </div>
      }
    >
      <ProductDetailServerContent id={productSlug} />
    </Suspense>
  );
}
