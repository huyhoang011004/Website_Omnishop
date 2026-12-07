import { Suspense } from 'react';
import type { Metadata } from 'next';
import CategoryClient from '@/features/categories/components/CategoryClient';
import {
  getCategoryBrands,
  getCategoryBySlug,
  getCategoryProducts,
} from '@/features/categories/services/category.service';
import { getPublicSettings } from '@/features/settings/services/settings.service';
import type { Category } from '@/types/product';

interface CategoryPageProps {
  params: Promise<{ categorySlug: string }>;
}

function formatFallbackCategoryName(slug: string): string {
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { categorySlug } = await params;
  const [category, settings] = await Promise.all([
    getCategoryBySlug(categorySlug),
    getPublicSettings(),
  ]);
  const name = category?.name || formatFallbackCategoryName(categorySlug);

  return {
    title: category?.seoTitle || `${name} chính hãng | ${settings.storeName}`,
    description:
      category?.seoDescription ||
      category?.description ||
      `Mua ${name} chính hãng tại ${settings.storeName} với giá tốt nhất và chính sách bảo hành minh bạch.`,
  };
}

async function CategoryServerContent({ slug }: { slug: string }) {
  const [fetchedCategory, productsRes] = await Promise.all([
    getCategoryBySlug(slug),
    getCategoryProducts({ slug, page: 1, limit: 10, brand: 'all', sort: 'newest' }),
  ]);

  const availableBrands = fetchedCategory?._id
    ? await getCategoryBrands(fetchedCategory._id)
    : [];

  const fallbackName = formatFallbackCategoryName(slug);
  const category: Category = fetchedCategory ?? {
    _id: slug,
    name: fallbackName,
    slug,
    description: `Khám phá các dòng sản phẩm ${fallbackName} chính hãng chất lượng cao.`,
  };

  return (
    <CategoryClient
      slug={slug}
      initialData={{
        category,
        products: productsRes.products,
        totalProducts: productsRes.total,
        totalPages: productsRes.totalPages,
        availableBrands,
      }}
    />
  );
}

export default async function CategoryProductsPage({ params }: CategoryPageProps) {
  const { categorySlug } = await params;

  return (
    <Suspense
      fallback={
        <div className='min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8'>
          <div className='h-12 w-12 animate-spin rounded-full border-3 border-primary border-t-transparent' />
          <p className='mt-3 text-xs font-medium text-slate-500'>Đang tải sản phẩm danh mục...</p>
        </div>
      }
    >
      <CategoryServerContent slug={categorySlug} />
    </Suspense>
  );
}
