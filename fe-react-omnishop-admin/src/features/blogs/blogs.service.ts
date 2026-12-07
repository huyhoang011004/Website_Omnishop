import { httpClient } from '@/lib/http-client';
import type {
  BlogMutationPayload,
  BlogMutationResponse,
  BlogsListParams,
  BlogsListResponse,
} from './blogs.types';

export const blogsService = {
  getBlogs: (params: BlogsListParams) =>
    httpClient.get<BlogsListResponse>('/blogs', {
      params: {
        showAll: true,
        page: params.page ?? 1,
        limit: params.limit ?? 8,
        category: params.category || undefined,
        keyword: params.keyword || undefined,
      },
    }),

  createBlog: (payload: BlogMutationPayload) =>
    httpClient.post<BlogMutationResponse>('/blogs', payload),

  updateBlog: (id: string, payload: BlogMutationPayload) =>
    httpClient.put<BlogMutationResponse>(`/blogs/${id}`, payload),

  toggleBlogStatus: (id: string) =>
    httpClient.patch<BlogMutationResponse>(`/blogs/${id}`),

  deleteBlog: (id: string) =>
    httpClient.delete<BlogMutationResponse>(`/blogs/${id}`),
};
