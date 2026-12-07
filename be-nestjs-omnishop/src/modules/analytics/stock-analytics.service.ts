import { Injectable } from '@nestjs/common';
import { getVnDayRange, getVnNow, getVnPeriodRange } from '../../common/utils/vn-date.helper';
import { AnalyticsRepository } from './repositories/analytics.repository';
import { StockAnalyticsRepository } from './repositories/stock-analytics.repository';

const DAILY_TARGET_VND = 1_000_000_000;
const CHANNEL_COLORS: Record<string, string> = {
  COD: '#10b981',
  MOMO: '#a50064',
  VNPAY: '#3b82f6',
  'Trả góp 0%': '#f59e0b',
};

@Injectable()
export class StockAnalyticsService {
  constructor(
    private readonly stockAnalyticsRepository: StockAnalyticsRepository,
    private readonly analyticsRepository: AnalyticsRepository,
  ) {}

  async getLowStockProducts(threshold = 5, limit = 5, branchId?: string) {
    return this.stockAnalyticsRepository.aggregateLowStockProducts(threshold, limit, branchId);
  }

  async getOldStockProducts(days = 60, limit = 5, branchId?: string) {
    const now = getVnNow();
    const cutoffDate = new Date(now.getTime() - days * 86_400_000);
    return this.stockAnalyticsRepository.aggregateOldStockProducts(cutoffDate, now, limit, branchId);
  }

  async getDashboardOverview(scopedBranchId?: string) {
    const now = getVnNow();
    const { start: todayStart, end: todayEnd } = getVnDayRange(now);
    const yesterdayRef = new Date(todayStart.getTime() - 12 * 3600_000);
    const { start: yesterdayStart, end: yesterdayEnd } = getVnDayRange(yesterdayRef);
    const oldStockCutoff = new Date(now.getTime() - 60 * 86_400_000);
    const { startDate: monthStart } = getVnPeriodRange('month', now);

    const [ordersData, invData, lowStockItems, bestSelling] = await Promise.all([
      this.stockAnalyticsRepository.aggregateDashboardOrders(
        todayStart,
        todayEnd,
        yesterdayStart,
        yesterdayEnd,
        scopedBranchId,
      ),
      this.stockAnalyticsRepository.aggregateDashboardInventoryAndVouchers(
        now,
        oldStockCutoff,
        scopedBranchId,
      ),
      this.stockAnalyticsRepository.aggregateLowStockProducts(5, 3, scopedBranchId),
      this.analyticsRepository.aggregateBestSellingProducts({
        startDate: monthStart,
        endDate: now,
        branchId: scopedBranchId,
        limit: 5,
        sortField: 'totalRevenue',
      }),
    ]);

    const todayData = ordersData.todayAgg[0] || { total: 0, cancelled: 0, revenue: 0, voucherCount: 0 };
    const yesterdayData = ordersData.yesterdayAgg[0] || { total: 0, cancelled: 0 };
    const newOrdersToday = todayData.total || 0;
    const yesterdayOrders = yesterdayData.total || 0;
    const orderGrowthRate =
      yesterdayOrders > 0
        ? Math.round(((newOrdersToday - yesterdayOrders) / yesterdayOrders) * 100)
        : newOrdersToday > 0
          ? 100
          : 0;

    const realtimeRevenue = todayData.revenue || 0;
    const targetProgress = Math.min(Math.round((realtimeRevenue / DAILY_TARGET_VND) * 100), 100);
    const cancellationRate =
      newOrdersToday > 0 ? Math.round(((todayData.cancelled || 0) / newOrdersToday) * 1000) / 10 : 0;
    const yesterdayCancelRate =
      yesterdayOrders > 0
        ? Math.round(((yesterdayData.cancelled || 0) / yesterdayOrders) * 1000) / 10
        : 0;
    const cancellationGrowthRate =
      yesterdayCancelRate > 0
        ? Math.round(((cancellationRate - yesterdayCancelRate) / yesterdayCancelRate) * 100)
        : cancellationRate > 0
          ? 100
          : 0;

    const totalToday = ordersData.channelsAgg.reduce((sum, c) => sum + c.count, 0) || 1;
    const channels = ordersData.channelsAgg.map((c) => ({
      name: c._id,
      value: Math.round((c.count / totalToday) * 1000) / 10,
      color: CHANNEL_COLORS[c._id] || '#6b7280',
    }));
    for (const method of ['COD', 'MOMO', 'VNPAY', 'Trả góp 0%']) {
      if (!channels.find((c) => c.name === method)) {
        channels.push({ name: method, value: 0, color: CHANNEL_COLORS[method] });
      }
    }

    const stockData = invData.stockAgg[0] || { inStock: 0, lowStock: 0, outOfStock: 0 };
    const totalStock =
      stockData.inStock + stockData.lowStock + stockData.outOfStock || 1;
    const stockStatus = [
      { name: 'Còn hàng', value: Math.round((stockData.inStock / totalStock) * 1000) / 10, color: '#10b981' },
      { name: 'Sắp hết', value: Math.round((stockData.lowStock / totalStock) * 1000) / 10, color: '#f59e0b' },
      { name: 'Hết hàng', value: Math.round((stockData.outOfStock / totalStock) * 1000) / 10, color: '#ef4444' },
      { name: 'Tồn lâu ngày', value: Math.round((invData.oldStockCount / totalStock) * 1000) / 10, color: '#8b5cf6' },
    ];

    const logs = [
      ...ordersData.recentOrders.map((order) => {
        const userObj = order.user as unknown as { name?: string };
        const diffMs = now.getTime() - new Date(order.createdAt ?? now).getTime();
        const hours = Math.floor(diffMs / 3_600_000);
        const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
        return {
          id: `order_${order._id}`,
          type: 'order',
          time: hours > 0 ? `${hours} giờ trước` : `${minutes} phút trước`,
          text: `${userObj?.name || 'Khách'} đã đặt đơn hàng #${String(order._id).slice(-6).toUpperCase()} - ${order.orderItems?.length || 0} sản phẩm`,
          value: `${(order.totalPrice ?? 0).toLocaleString()}₫`,
        };
      }),
      ...lowStockItems.map((item) => ({
        id: `stock_${item._id}`,
        type: 'alert_stock',
        time: 'Cảnh báo',
        text: `Sản phẩm "${item.productName}" chỉ còn ${item.stock} sản phẩm trong kho`,
        value: `⚠ ${item.stock}`,
      })),
      ...invData.expiringVouchers.map((voucher) => {
        const daysLeft = Math.ceil(
          (new Date(voucher.expiryDate as Date).getTime() - now.getTime()) / 86_400_000,
        );
        return {
          id: `voucher_${voucher._id}`,
          type: 'alert_voucher',
          time: `${daysLeft} ngày`,
          text: `Mã giảm giá "${voucher.code}" sắp hết hạn`,
          value: `🔥 ${voucher.usedCount}/${voucher.usageLimit}`,
        };
      }),
    ];

    const topSales = bestSelling.map((item, idx) => {
      const rawImage = (item as { image?: string[] | string | null }).image;
      const images = Array.isArray(rawImage)
        ? rawImage.filter((u): u is string => typeof u === 'string' && u.length > 0)
        : typeof rawImage === 'string' && rawImage
          ? [rawImage]
          : [];
      return {
        rank: idx + 1,
        name: (item as { productName?: string }).productName || 'Unknown',
        category: (item as { category?: string }).category || 'Chưa phân loại',
        revenue: (item as { totalRevenue?: number }).totalRevenue || 0,
        images,
      };
    });

    const topBranches = ordersData.branchSpeedAgg.map((item, idx) => {
      const minsTotal = Math.round(item.avgProcessingTime || 0);
      const hrs = Math.floor(minsTotal / 60);
      const mins = minsTotal % 60;
      return {
        rank: idx + 1,
        name: item.branchName,
        time: hrs > 0 ? `${hrs}h${mins}m` : `${mins} phút`,
        status: minsTotal <= 120 ? 'Siêu tốc' : minsTotal <= 360 ? 'Nhanh' : 'Trung bình',
      };
    });

    return {
      kpis: {
        newOrdersToday,
        orderGrowthRate,
        realtimeRevenue,
        targetProgress,
        cancellationRate,
        cancellationGrowthRate,
        voucherScans: todayData.voucherCount || 0,
        topVoucherCode: ordersData.topVoucherAgg[0]?._id ?? 'Chưa có',
      },
      channels,
      stockStatus,
      logs,
      topSales,
      topBranches,
    };
  }
}
