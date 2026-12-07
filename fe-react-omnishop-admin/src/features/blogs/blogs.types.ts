import type { Blog, BlogCategory, BlogStatus } from '@/types';

export type { Blog, BlogCategory, BlogStatus };

export interface BlogsListParams {
  category?: string;
  keyword?: string;
  page?: number;
  limit?: number;
}

export interface BlogsListResponse {
  currentPage?: number;
  pages?: number;
  total?: number;
  data: Blog[];
}

export interface BlogMutationPayload {
  title: string;
  content: string;
  summary: string;
  category: string;
  featuredImage: string;
  status: string;
  tags?: string[];
  metaTitle?: string;
  metaDescription?: string;
}

export interface BlogMutationResponse {
  message?: string;
  data?: Blog;
}
