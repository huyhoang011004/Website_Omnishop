import { useState, useEffect, useRef } from 'react';
import {
  fetchCategoryInfo,
  fetchCategoryProducts,
  fetchCategoryBrands,
} from '@/features/categories/actions/category-actions';
import type { Category, Product } from '@/types/product';

export interface CategoryInitialData {
  category?: Category | null;
  products?: Product[];
  totalProducts?: number;
  totalPages?: number;
  availableBrands?: string[];
}

export function useCategory(slug: string, initialData?: CategoryInitialData) {
  const [category, setCategory] = useState<Category | null>(initialData?.category ?? null);
  const [products, setProducts] = useState<Product[]>(initialData?.products ?? []);
  const [loading, setLoading] = useState(!initialData?.products);
  const [loadingMore, setLoadingMore] = useState(false);

  const [brandFilter, setBrandFilter] = useState('all');
  const [priceSort, setPriceSort] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialData?.totalPages ?? 1);
  const [totalProducts, setTotalProducts] = useState(initialData?.totalProducts ?? 0);
  const [availableBrands, setAvailableBrands] = useState<string[]>(initialData?.availableBrands ?? []);
  const hasInitialProducts = useRef(Boolean(initialData?.products));

  const [showFullSeo, setShowFullSeo] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const limitPerPage = 10;

  useEffect(() => {
    if (!slug || initialData?.category) return;

    async function fetchCategoryInfoData() {
      let resolvedCategoryId: string | undefined;
      const catRes = await fetchCategoryInfo(slug);
      if (catRes?.success && catRes.data) {
        setCategory(catRes.data);
        resolvedCategoryId = catRes.data._id;
      } else {
        const catName = slug
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        setCategory({
          _id: slug,
          name: catName,
          slug,
          description: `Khám phá các dòng sản phẩm ${catName} chính hãng chất lượng cao.`,
        });
      }

      const distinctBrands = await fetchCategoryBrands(resolvedCategoryId);
      setAvailableBrands(distinctBrands);
    }

    fetchCategoryInfoData();
  }, [slug, initialData?.category]);

  useEffect(() => {
    if (!slug) return;
    if (hasInitialProducts.current && brandFilter === 'all' && priceSort === 'newest' && currentPage === 1) {
      hasInitialProducts.current = false;
      return;
    }

    async function loadProductsData() {
      if (currentPage === 1) setLoading(true);
      else setLoadingMore(true);

      const res = await fetchCategoryProducts(slug, currentPage, limitPerPage, brandFilter, priceSort);

      if (res?.success) {
        const newProducts = res.products || res.data || [];
        setProducts((prev) => (currentPage === 1 ? newProducts : [...prev, ...newProducts]));
        setTotalPages(res.totalPages || 1);
        setTotalProducts(res.totalProducts || 0);
      } else if (currentPage === 1) {
        setProducts([]);
      }
      setLoading(false);
      setLoadingMore(false);
    }

    loadProductsData();
  }, [slug, brandFilter, priceSort, currentPage]);

  const handleBrandChange = (brand: string) => {
    setBrandFilter(brand);
    setCurrentPage(1);
  };

  const handleSortChange = (sort: string) => {
    setPriceSort(sort);
    setCurrentPage(1);
  };

  const loadMoreProducts = () => {
    if (currentPage < totalPages) setCurrentPage((prev) => prev + 1);
  };

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const categoryName = category?.name || 'sản phẩm';
  const currentSeo = {
    seoTitle: category?.seoTitle || `${categoryName} Chính Hãng, Giá Tốt`,
    toc: [`Thông tin chung về ${categoryName}`],
    content:
      category?.seoContent ||
      `<h3>Thông tin chung về ${categoryName}</h3><p>${category?.description || `Khám phá các sản phẩm ${categoryName} chính hãng với chất lượng đảm bảo và dịch vụ hỗ trợ tận tâm.`}</p>`,
    faqs:
      category?.faqs && category.faqs.length > 0
        ? category.faqs
        : [
            {
              q: `Sản phẩm ${categoryName} có được bảo hành chính hãng không?`,
              a: `Tất cả sản phẩm thuộc danh mục ${categoryName} đều được bảo hành và đổi trả theo chính sách của cửa hàng.`,
            },
          ],
  };

  return {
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
    setOpenFaqIndex,
    limitPerPage,
    handleBrandChange,
    handleSortChange,
    loadMoreProducts,
    toggleFaq,
    currentSeo,
  };
}
