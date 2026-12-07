import { serverFetchJson } from '@/lib/server-fetch';
import type { ApiResponse, Banner, FlashSale, PaginatedResponse, PublicSettings } from '@/types/common';
import type { Blog } from '@/types/blog';
import type { Category, Product } from '@/types/product';

export async function getHomeCategories(): Promise<Category[]> {
  const res = await serverFetchJson<ApiResponse<Category[]> | Category[]>('/categories', {
    revalidate: 300,
    tags: ['categories'],
  });
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getHomeProducts(limit = 100): Promise<Product[]> {
  const res = await serverFetchJson<PaginatedResponse<Product> | Product[]>(
    `/products?limit=${limit}`,
    { revalidate: 300, tags: ['products'] },
  );
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.products)) return res.products;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getHomeTradeInProducts(): Promise<Product[]> {
  const res = await serverFetchJson<ApiResponse<Product[]> | Product[]>('/products/trade-in', {
    revalidate: 300,
    tags: ['products', 'trade-in'],
  });
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getHomeBlogs(limit = 3): Promise<Blog[]> {
  const res = await serverFetchJson<PaginatedResponse<Blog> | Blog[]>(`/blogs?limit=${limit}`, {
    revalidate: 300,
    tags: ['blogs'],
  });
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.blogs)) return res.blogs;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getHomeFlashSale(): Promise<FlashSale | null> {
  const res = await serverFetchJson<ApiResponse<FlashSale>>('/flash-sales/current', {
    revalidate: 60,
    tags: ['flash-sales'],
  });
  return res?.data ?? null;
}

export async function getHomeBanners(position?: string): Promise<Banner[]> {
  const endpoint = position
    ? `/banners?isActive=true&position=${encodeURIComponent(position)}`
    : '/banners?isActive=true';
  const res = await serverFetchJson<ApiResponse<Banner[]> | Banner[]>(endpoint, {
    revalidate: 300,
    tags: ['banners'],
  });
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export interface HomeSectionItem {
  _id: string;
  title: string;
  subtitle?: string;
  category?: { _id: string; name: string; slug?: string } | string | null;
  brandFilter: string[];
  themeColor: string;
  limit: number;
  order: number;
  isActive: boolean;
}

export async function getHomeSections(): Promise<HomeSectionItem[]> {
  const res = await serverFetchJson<ApiResponse<HomeSectionItem[]> | HomeSectionItem[]>(
    '/home-sections',
    { revalidate: 300, tags: ['home-sections'] },
  );
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getPublicSettings(): Promise<PublicSettings | null> {
  const res = await serverFetchJson<ApiResponse<PublicSettings> | PublicSettings>(
    '/settings/public',
    { revalidate: 300, tags: ['settings'] },
  );
  if (!res) return null;
  if ('data' in res && res.data) return res.data;
  return res as PublicSettings;
}
