import { serverFetchJson } from '@/lib/server-fetch';
import type { ApiResponse, FlashSale, PaginatedResponse } from '@/types/common';
import type { Blog } from '@/types/blog';
import type { Branch, Product, Review } from '@/types/product';

export async function getProductByIdOrSlug(idOrSlug: string): Promise<Product | null> {
  const res = await serverFetchJson<ApiResponse<Product>>(
    `/products/${encodeURIComponent(idOrSlug)}`,
    { revalidate: 300, tags: ['products', `product-${idOrSlug}`] },
  );
  return res?.data ?? null;
}

export async function getBranches(): Promise<Branch[]> {
  const res = await serverFetchJson<ApiResponse<Branch[]> | Branch[]>('/branches', {
    revalidate: 300,
    tags: ['branches'],
  });
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getRelatedProducts(
  productId: string,
  limit = 10,
  isUsed?: boolean,
  exclude: string[] = [],
): Promise<Product[]> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (isUsed !== undefined) query.set('isUsed', String(isUsed));
  if (exclude.length > 0) query.set('exclude', exclude.join(','));

  const res = await serverFetchJson<ApiResponse<Product[]> | Product[]>(
    `/products/${encodeURIComponent(productId)}/related?${query.toString()}`,
    { revalidate: 300, tags: ['products'] },
  );
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export interface ProductReviewsResult {
  reviews: Review[];
  total: number;
  totalPages: number;
}

export async function getProductReviews(
  productId: string,
  page = 1,
  limit = 5,
): Promise<ProductReviewsResult> {
  const res = await serverFetchJson<PaginatedResponse<Review>>(
    `/reviews/product/${encodeURIComponent(productId)}?page=${page}&limit=${limit}`,
    { revalidate: 120, tags: [`reviews-${productId}`] },
  );
  const reviews = Array.isArray(res?.data) ? res.data : [];
  const total = res?.total ?? res?.pagination?.total ?? reviews.length;
  const totalPages = res?.totalPages ?? res?.pagination?.totalPages ?? 1;
  return { reviews, total, totalPages };
}

export async function getProductNews(productId: string, limit = 4): Promise<Blog[]> {
  const res = await serverFetchJson<PaginatedResponse<Blog> | Blog[]>(
    `/blogs?related=${encodeURIComponent(productId)}&limit=${limit}`,
    { revalidate: 300, tags: ['blogs'] },
  );
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getCurrentFlashSale(): Promise<FlashSale | null> {
  const res = await serverFetchJson<ApiResponse<FlashSale>>('/flash-sales/current', {
    revalidate: 60,
    tags: ['flash-sales'],
  });
  return res?.data ?? null;
}
