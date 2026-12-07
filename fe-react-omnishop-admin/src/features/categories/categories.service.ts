import { httpClient } from '@/lib/http-client';
import type {
  CategoryMutationResponse,
  CategoryPayload,
  CategoryTreeNode,
} from './categories.types';

type GetCategoriesRawResponse =
  | CategoryTreeNode[]
  | { data?: CategoryTreeNode[] };

export const categoriesService = {
  async getAll(): Promise<CategoryTreeNode[]> {
    const res = await httpClient.get<GetCategoriesRawResponse>('/categories/all');
    if (Array.isArray(res)) return res;
    return res.data ?? [];
  },

  create(payload: CategoryPayload): Promise<CategoryMutationResponse> {
    return httpClient.post<CategoryMutationResponse>('/categories', payload);
  },

  update(id: string, payload: CategoryPayload): Promise<CategoryMutationResponse> {
    return httpClient.put<CategoryMutationResponse>(`/categories/${id}`, payload);
  },

  remove(id: string): Promise<CategoryMutationResponse> {
    return httpClient.delete<CategoryMutationResponse>(`/categories/${id}`);
  },
};
