import { httpClient } from '@/lib/http-client';
import type {
  AnalyticsOverview,
  BestSellingProductItem,
  BranchRankingItem,
  ChartDataResponse,
  LowStockProductItem,
  OldStockProductItem,
  OrderStatusSummary,
} from './analytics.types';

interface ApiDataWrapper<T> {
  data?: T;
}

function unwrapData<T>(res: ApiDataWrapper<T> | T): T {
  if (typeof res === 'object' && res !== null && 'data' in res && res.data !== undefined) {
    return res.data;
  }
  return res as T;
}

export interface AnalyticsQueryParams {
  period: string;
  branchId?: string;
  startDate?: string;
  endDate?: string;
}

export const analyticsService = {
  async getOverview(params: AnalyticsQueryParams): Promise<AnalyticsOverview> {
    const res = await httpClient.get<ApiDataWrapper<AnalyticsOverview> | AnalyticsOverview>(
      '/analytics',
      { params: { ...params } },
    );
    return unwrapData(res);
  },

  async getBestSellingProducts(
    params: AnalyticsQueryParams & { limit?: number; sortBy?: string },
  ): Promise<BestSellingProductItem[]> {
    const res = await httpClient.get<
      ApiDataWrapper<BestSellingProductItem[]> | BestSellingProductItem[]
    >('/analytics/best-selling', {
      params: { limit: 10, sortBy: 'qty', ...params },
    });
    return unwrapData(res) ?? [];
  },

  async getChartData(params: AnalyticsQueryParams): Promise<ChartDataResponse> {
    const res = await httpClient.get<ApiDataWrapper<ChartDataResponse> | ChartDataResponse>(
      '/analytics/chart-data',
      { params: { ...params } },
    );
    const data = unwrapData(res);
    return {
      chartData: data?.chartData ?? [],
      granularity: data?.granularity ?? 'day',
    };
  },

  async getOrderStatusSummary(branchId?: string): Promise<OrderStatusSummary> {
    const res = await httpClient.get<ApiDataWrapper<OrderStatusSummary> | OrderStatusSummary>(
      '/analytics/order-status',
      { params: branchId ? { branchId } : undefined },
    );
    return unwrapData(res);
  },

  async getLowStockProducts(
    threshold = 5,
    limit = 5,
    branchId?: string,
  ): Promise<LowStockProductItem[]> {
    const res = await httpClient.get<
      ApiDataWrapper<LowStockProductItem[]> | LowStockProductItem[]
    >('/analytics/low-stock', {
      params: { threshold, limit, branchId: branchId || undefined },
    });
    return unwrapData(res) ?? [];
  },

  async getOldStockProducts(
    days = 60,
    limit = 5,
    branchId?: string,
  ): Promise<OldStockProductItem[]> {
    const res = await httpClient.get<
      ApiDataWrapper<OldStockProductItem[]> | OldStockProductItem[]
    >('/analytics/old-stock', {
      params: { days, limit, branchId: branchId || undefined },
    });
    return unwrapData(res) ?? [];
  },

  async getBranchRanking(params: {
    period: string;
    limit?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<BranchRankingItem[]> {
    const res = await httpClient.get<
      ApiDataWrapper<BranchRankingItem[]> | BranchRankingItem[]
    >('/analytics/branch-ranking', { params: { limit: 10, ...params } });
    return unwrapData(res) ?? [];
  },
};
