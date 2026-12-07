import { Suspense } from 'react';
import type { Metadata } from 'next';
import CategoriesSection from '@/features/home/components/CategoriesSection';
import FlashSaleSection from '@/features/home/components/FlashSaleSection';
import ProductSection from '@/features/home/components/ProductSection';
import CustomerGallery from '@/features/home/components/CustomerGallery';
import BlogSection from '@/features/home/components/BlogSection';
import TradeInSection from '@/features/home/components/TradeInSection';
import {
  HorizontalBanner,
  GridBanners,
  PartnerLogos,
} from '@/features/home/components/PromoBanners';
import {
  getHomeBlogs,
  getHomeCategories,
  getHomeFlashSale,
  getHomeProducts,
  getHomeSections,
  getHomeTradeInProducts,
} from '@/features/home/services/home.service';
import { getCategoryProducts } from '@/features/categories/services/category.service';
import { filterProductsForSection } from '@/features/home/utils/section-products';
import { getPublicSettings } from '@/features/settings/services/settings.service';
import type { Product } from '@/types/product';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  return {
    title: settings.seoTitle || settings.storeName,
    description: settings.seoDescription || settings.tagline,
  };
}

function SectionSkeleton() {
  return (
    <div className='flex overflow-x-auto gap-3 pb-3 animate-pulse no-scrollbar'>
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className='bg-white dark:bg-slate-900 h-[260px] w-[160px] sm:w-[210px] shrink-0 rounded-xl border border-slate-100 dark:border-slate-800'
        />
      ))}
    </div>
  );
}

async function FlashSaleServerBlock() {
  const flashSaleCampaign = await getHomeFlashSale();
  const flashSaleProducts = flashSaleCampaign?.products ?? [];
  return (
    <FlashSaleSection
      loading={false}
      flashSaleCampaign={flashSaleCampaign}
      flashSaleProducts={flashSaleProducts}
    />
  );
}

async function TradeInServerBlock({ fallbackProducts }: { fallbackProducts: Product[] }) {
  const tradeInRes = await getHomeTradeInProducts();
  const tradeInProducts =
    tradeInRes.length > 0
      ? tradeInRes
      : fallbackProducts.filter((p) => (p.tradeInBonus ?? 0) > 0);
  return <TradeInSection loading={false} tradeInProducts={tradeInProducts} />;
}

async function BlogServerBlock() {
  const blogs = await getHomeBlogs(3);
  return <BlogSection loading={false} blogs={blogs} />;
}

export default async function ShopHomepage() {
  const [settings, categories, allProducts, homeSections] = await Promise.all([
    getPublicSettings(),
    getHomeCategories(),
    getHomeProducts(100),
    getHomeSections(),
  ]);

  const activeSections = homeSections.filter((s) => s.isActive !== false);
  const sectionProductsList = await Promise.all(
    activeSections.map(async (section) => {
      const catIdOrSlug =
        section.category && typeof section.category === 'object'
          ? section.category.slug || section.category._id
          : section.category || null;
      if (!catIdOrSlug) {
        return filterProductsForSection(allProducts, section, categories);
      }
      const fetchLimit = Math.max(section.limit || 10, section.brandFilter?.length ? 50 : 12);
      const res = await getCategoryProducts({
        slug: catIdOrSlug,
        limit: fetchLimit,
      });
      if (res.products.length > 0) {
        return filterProductsForSection(
          res.products,
          { ...section, category: null },
          categories,
        );
      }
      return filterProductsForSection(allProducts, section, categories);
    }),
  );

  return (
    <div className='min-h-screen bg-slate-50 font-sans pb-12 space-y-6'>
      <CategoriesSection categories={categories} allProducts={allProducts} />

      <div className='max-w-[1400px] mx-auto px-[30px] space-y-8 py-2'>
        <HorizontalBanner />

        {settings.enableFlashSale ? (
          <Suspense fallback={<SectionSkeleton />}>
            <FlashSaleServerBlock />
          </Suspense>
        ) : null}

        {settings.enableTradeIn ? (
          <Suspense fallback={<SectionSkeleton />}>
            <TradeInServerBlock fallbackProducts={allProducts} />
          </Suspense>
        ) : null}

        {activeSections.length > 0 ? (
          activeSections.map((section, idx) => {
            const sectionProducts = sectionProductsList[idx] ?? [];
            const catSlug =
              section.category && typeof section.category === 'object'
                ? section.category.slug
                : undefined;
            const viewAllLink = catSlug ? `/${catSlug}` : '/search';
            const tabs =
              section.brandFilter && section.brandFilter.length > 0
                ? ['Xem tất cả', ...section.brandFilter]
                : undefined;

            return (
              <div key={section._id} className='space-y-8'>
                <ProductSection
                  title={section.title}
                  products={sectionProducts}
                  themeColor={section.themeColor}
                  viewAllLink={viewAllLink}
                  tabs={tabs}
                />
                {idx === 1 ? (
                  <>
                    <GridBanners />
                    <HorizontalBanner />
                  </>
                ) : null}
              </div>
            );
          })
        ) : (
          <ProductSection
            title='Sản phẩm nổi bật'
            products={allProducts.slice(0, 12)}
            themeColor='red'
            viewAllLink='/search'
          />
        )}

        <CustomerGallery />

        <Suspense fallback={<SectionSkeleton />}>
          <BlogServerBlock />
        </Suspense>

        <PartnerLogos />
      </div>
    </div>
  );
}
