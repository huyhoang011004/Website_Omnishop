import { httpClient } from '@/lib/http-client';
import type {
  FlashSale,
  FlashSaleDetailResponse,
  FlashSaleListResponse,
  FlashSaleMutationResponse,
  FlashSalePayload,
  ProductSearchItem,
} from './flashsale.types';

export interface FlashSalePageData {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  data: FlashSale[];
}

interface ProductSearchResponse {
  products?: ProductSearchItem[];
  data?: ProductSearchItem[];
}

export const flashSaleService = {
  getAll: async (page = 1, limit = 8): Promise<FlashSalePageData> => {
    const res = await httpClient.get<FlashSaleListResponse>(
      '/flash-sales/admin/all',
      { params: { page, limit } },
    );
    return {
      currentPage: res.currentPage ?? page,
      totalPages: res.totalPages ?? 1,
      totalCount: res.totalCount ?? 0,
      data: res.data ?? [],
    };
  },

  getById: async (id: string): Promise<FlashSale> => {
    const res = await httpClient.get<FlashSaleDetailResponse>(
      `/flash-sales/admin/${id}`,
    );
    if (!res.data) {
      throw new Error(res.message || 'Không thể lấy thông tin chi tiết Flash Sale.');
    }
    return res.data;
  },

  create: async (payload: FlashSalePayload): Promise<FlashSaleMutationResponse> => {
    return httpClient.post<FlashSaleMutationResponse>('/flash-sales/admin', payload);
  },

  update: async (
    id: string,
    payload: Partial<FlashSalePayload>,
  ): Promise<FlashSaleMutationResponse> => {
    return httpClient.put<FlashSaleMutationResponse>(
      `/flash-sales/admin/${id}`,
      payload,
    );
  },

  remove: async (id: string): Promise<FlashSaleMutationResponse> => {
    return httpClient.delete<FlashSaleMutationResponse>(`/flash-sales/admin/${id}`);
  },

  toggleStatus: async (id: string): Promise<FlashSaleMutationResponse> => {
    return httpClient.patch<FlashSaleMutationResponse>(
      `/flash-sales/admin/${id}/status`,
    );
  },

  searchProducts: async (search: string): Promise<ProductSearchItem[]> => {
    const res = await httpClient.get<ProductSearchResponse>('/products', {
      params: { page: 1, limit: 15, search },
    });
    return res.products ?? res.data ?? [];
  },
};
