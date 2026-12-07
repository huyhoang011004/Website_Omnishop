import { httpClient } from '@/lib/http-client';
import type { AdminOrder } from './order.types';

interface PaginatedOrdersPayload {
  items?: AdminOrder[];
  total?: number;
  page?: number;
  limit?: number;
}

type RawOrdersResponse =
  | AdminOrder[]
  | PaginatedOrdersPayload
  | {
      success?: boolean;
      data?: AdminOrder[] | PaginatedOrdersPayload;
    };

interface OrderMutationResponse {
  success?: boolean;
  message?: string;
}

const LEGACY_STATUS_MAP: Record<string, string> = {
  'Đang xử lý': 'Chờ xác nhận',
  'Đã xác nhận': 'Chờ lấy hàng',
  'Đang giao hàng': 'Đang giao',
  'Đã hoàn thành': 'Đã giao',
};

export interface PaginatedOrdersResult {
  items: AdminOrder[];
  total: number;
  page: number;
  limit: number;
}

export interface OrderQueryParams {
  branchId?: string | null;
  page?: number;
  limit?: number;
  status?: string;
}

export function normalizeOrder(order: AdminOrder): AdminOrder {
  const raw = order.orderStatus || '';
  return {
    ...order,
    orderStatus: LEGACY_STATUS_MAP[raw] || raw || 'Chờ xác nhận',
  };
}

function unwrapPaginatedOrders(
  res: RawOrdersResponse,
  fallbackPage: number,
  fallbackLimit: number,
): PaginatedOrdersResult {
  if (Array.isArray(res)) {
    return {
      items: res.map(normalizeOrder),
      total: res.length,
      page: fallbackPage,
      limit: fallbackLimit,
    };
  }
  if ('items' in res && Array.isArray(res.items)) {
    return {
      items: res.items.map(normalizeOrder),
      total: res.total ?? res.items.length,
      page: res.page ?? fallbackPage,
      limit: res.limit ?? fallbackLimit,
    };
  }
  if ('data' in res && res.data) {
    if (Array.isArray(res.data)) {
      return {
        items: res.data.map(normalizeOrder),
        total: res.data.length,
        page: fallbackPage,
        limit: fallbackLimit,
      };
    }
    if ('items' in res.data && Array.isArray(res.data.items)) {
      return {
        items: res.data.items.map(normalizeOrder),
        total: res.data.total ?? res.data.items.length,
        page: res.data.page ?? fallbackPage,
        limit: res.data.limit ?? fallbackLimit,
      };
    }
  }
  return { items: [], total: 0, page: fallbackPage, limit: fallbackLimit };
}

export const orderService = {
  async getAll(params?: OrderQueryParams): Promise<PaginatedOrdersResult> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const status =
      params?.status && params.status !== 'all' ? params.status : undefined;
    const res = await httpClient.get<RawOrdersResponse>('/orders', {
      params: {
        branchId: params?.branchId || undefined,
        page,
        limit,
        status,
      },
    });
    return unwrapPaginatedOrders(res, page, limit);
  },

  updateStatus(id: string, status: string): Promise<OrderMutationResponse> {
    return httpClient.put<OrderMutationResponse>(`/orders/${id}/status`, { status });
  },

  markDelivered(id: string): Promise<OrderMutationResponse> {
    return httpClient.put<OrderMutationResponse>(`/orders/${id}/deliver`);
  },

  remove(id: string): Promise<OrderMutationResponse> {
    return httpClient.delete<OrderMutationResponse>(`/orders/${id}`);
  },
};
