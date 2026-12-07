import { httpClient } from '@/lib/http-client';
import type { DashboardData } from './dashboard.types';

interface DashboardOverviewResponse {
  success?: boolean;
  data?: DashboardData;
}

export const dashboardService = {
  async getOverview(branchId?: string | null): Promise<DashboardData> {
    const res = await httpClient.get<DashboardOverviewResponse | DashboardData>(
      '/analytics/dashboard-overview',
      {
        params: branchId ? { branchId } : undefined,
      },
    );
    if ('kpis' in res) {
      return res;
    }
    if (!res.data) {
      throw new Error('Không nhận được dữ liệu tổng quan từ máy chủ.');
    }
    return res.data;
  },
};
