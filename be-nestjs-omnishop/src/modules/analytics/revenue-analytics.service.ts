import { Injectable } from '@nestjs/common';
import { getVnNow, getVnPeriodRange, parseVnDateRange } from '../../common/utils/vn-date.helper';
import { OrderStatus } from '../sales/order/schemas/order.schema';
import { QueryAnalyticsDto } from './dto/analytics.dto';
import { AnalyticsRepository } from './repositories/analytics.repository';

@Injectable()
export class RevenueAnalyticsService {
  constructor(private readonly analyticsRepository: AnalyticsRepository) {}

  private resolveDateRange(query: Pick<QueryAnalyticsDto, 'period' | 'startDate' | 'endDate'>) {
    if (query.startDate && query.endDate) {
      return parseVnDateRange(query.startDate, query.endDate);
    }
    return getVnPeriodRange(query.period ?? 'month', getVnNow());
  }

  async getAnalyticsData(query: QueryAnalyticsDto, scopedBranchId?: string) {
    const { startDate, endDate } = this.resolveDateRange(query);
    const branchId = scopedBranchId || query.branchId;
    const result = await this.analyticsRepository.aggregateRevenueSummary(
      startDate,
      endDate,
      branchId,
    );

    if (result.length === 0) {
      return {
        totalRevenue: 0,
        totalOrders: 0,
        totalProductsSold: 0,
        totalProfit: 0,
        avgOrderValue: 0,
      };
    }

    const data = result[0];
    return {
      totalRevenue: data.totalRevenue || 0,
      totalOrders: data.totalOrders || 0,
      totalProductsSold: data.totalProductsSold || 0,
      totalProfit: data.totalProfit || 0,
      avgOrderValue: data.totalOrders > 0 ? Math.round(data.totalRevenue / data.totalOrders) : 0,
    };
  }

  async getChartData(query: QueryAnalyticsDto, scopedBranchId?: string) {
    const { startDate, endDate } = this.resolveDateRange(query);
    const branchId = scopedBranchId || query.branchId;

    const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / 86_400_000);
    const granularity: 'hour' | 'day' | 'month' =
      diffDays <= 1 ? 'hour' : diffDays <= 60 ? 'day' : 'month';

    const result = await this.analyticsRepository.aggregateChartData(
      startDate,
      endDate,
      granularity,
      branchId,
    );

    const chartData = result.map((item) => {
      const { year, month, day = 1, hour = 0 } = item._id;
      let label: string;
      let isoDate: string;

      if (granularity === 'hour') {
        label = `${String(hour).padStart(2, '0')}:00`;
        isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00.000+07:00`;
      } else if (granularity === 'day') {
        label = `Ngày ${day}/${month}`;
        isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T00:00:00.000+07:00`;
      } else {
        label = `Tháng ${month}/${year}`;
        isoDate = `${year}-${String(month).padStart(2, '0')}-01T00:00:00.000+07:00`;
      }

      return {
        label,
        date: new Date(isoDate).toISOString(),
        totalRevenue: item.totalRevenue || 0,
        totalProfit: item.totalProfit || 0,
        totalOrders: item.totalOrders || 0,
        totalProductsSold: item.totalProductsSold || 0,
        avgOrderValue:
          item.totalOrders > 0 ? Math.round(item.totalRevenue / item.totalOrders) : 0,
      };
    });

    return { chartData, granularity };
  }

  async getOrderStatusSummary(branchId?: string) {
    const result = await this.analyticsRepository.aggregateOrderStatusSummary(branchId);
    const summary: Record<string, number> = {
      [OrderStatus.PENDING]: 0,
      [OrderStatus.PICKUP]: 0,
      [OrderStatus.SHIPPING]: 0,
      [OrderStatus.DELIVERED]: 0,
      [OrderStatus.CANCELLED]: 0,
      [OrderStatus.RETURNED]: 0,
    };

    for (const item of result) {
      if (summary[item._id] !== undefined) {
        summary[item._id] = item.count;
      }
    }
    return summary;
  }

  async getBranchRanking(query: QueryAnalyticsDto) {
    const { startDate, endDate } = this.resolveDateRange(query);
    const limit = Math.min(100, Math.max(1, query.limit ?? 10));
    const result = await this.analyticsRepository.aggregateBranchRanking(startDate, endDate, limit);

    if (result.length > 0) {
      const maxRevenue = result[0].totalRevenue;
      for (const item of result) {
        item.kpiPercent = maxRevenue > 0 ? Math.round((item.totalRevenue / maxRevenue) * 100) : 0;
      }
    }
    return result;
  }

  async getBestSellingProducts(query: QueryAnalyticsDto, scopedBranchId?: string) {
    const { startDate, endDate } = this.resolveDateRange(query);
    const branchId = scopedBranchId || query.branchId;
    const limit = Math.min(100, Math.max(1, query.limit ?? 10));
    const sortField =
      query.sortBy === 'revenue'
        ? 'totalRevenue'
        : query.sortBy === 'profit'
          ? 'totalProfit'
          : 'totalSold';

    return this.analyticsRepository.aggregateBestSellingProducts({
      startDate,
      endDate,
      branchId,
      limit,
      sortField,
    });
  }
}
