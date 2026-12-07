import { serverFetchJson } from '../../../lib/server-fetch.ts';
import type { ApiResponse, PaginatedResponse } from '@/types/common';
import type { Blog } from '@/types/blog';

export async function getBlogs(limit?: number): Promise<Blog[]> {
  const endpoint = limit ? `/blogs?limit=${limit}` : '/blogs';
  const res = await serverFetchJson<PaginatedResponse<Blog> | Blog[]>(endpoint, {
    revalidate: 300,
    tags: ['blogs'],
  });
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}

export async function getBlogBySlug(slug: string): Promise<Blog | null> {
  const res = await serverFetchJson<ApiResponse<Blog>>(
    `/blogs/slug/${encodeURIComponent(slug)}`,
    { revalidate: 300, tags: ['blogs', `blog-${slug}`] },
  );
  return res?.data ?? null;
}

export async function getRelatedBlogs(category: string, excludeId?: string): Promise<Blog[]> {
  const query = new URLSearchParams({ category });
  if (excludeId) query.set('currentId', excludeId);
  const res = await serverFetchJson<ApiResponse<Blog[]> | Blog[]>(
    `/blogs/related?${query.toString()}`,
    { revalidate: 300, tags: ['blogs'] },
  );
  if (!res) return [];
  if (Array.isArray(res)) return res;
  return Array.isArray(res.data) ? res.data : [];
}
